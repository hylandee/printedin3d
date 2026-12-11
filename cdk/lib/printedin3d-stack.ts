import * as cdk from 'aws-cdk-lib/core';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import { Construct } from 'constructs';
import * as path from 'path';

export interface PrintedIn3dStackProps extends cdk.StackProps {
  /** Apex domain, e.g. printedin3d.org. */
  domain: string;
  /**
   * true: the domain's DNS is in a Route 53 hosted zone in this account; the
   * stack validates the certificate and creates the records itself.
   * false: DNS is elsewhere (e.g. Namecheap). The deploy pauses until you add
   * the certificate's validation CNAME there, and you point apex + www at the
   * DistributionDomain output yourself.
   */
  route53: boolean;
}

export class PrintedIn3dStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: PrintedIn3dStackProps) {
    super(scope, id, props);

    const { domain } = props;
    const wwwDomain = `www.${domain}`;

    const zone = props.route53
      ? route53.HostedZone.fromLookup(this, 'Zone', { domainName: domain })
      : undefined;

    // CloudFront requires its certificate in us-east-1; this stack is pinned there.
    // Without a zone, CloudFormation waits here until the validation CNAME
    // (shown in the deploy output) exists at the DNS host.
    const certificate = new acm.Certificate(this, 'Certificate', {
      domainName: domain,
      subjectAlternativeNames: [wwwDomain],
      validation: acm.CertificateValidation.fromDns(zone),
    });

    const bucket = new s3.Bucket(this, 'Bucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Runs on every viewer request:
    //  - www -> apex
    //  - the redirects next.config.mjs used to do (a static export can't)
    //  - /foo/ -> /foo/index.html, since the S3 REST origin has no directory index
    const routerFn = new cloudfront.Function(this, 'RouterFn', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      code: cloudfront.FunctionCode.fromInline(`
var APEX = ${JSON.stringify(domain)};
var REDIRECTS = {
  '/': ['/homepage/', 302],
  '/smolt': ['/buy/', 301],
  '/smolt/': ['/buy/', 301]
};

function redirect(location, status) {
  return {
    statusCode: status,
    statusDescription: status === 301 ? 'Moved Permanently' : 'Found',
    headers: { location: { value: location } }
  };
}

function qs(querystring) {
  var parts = [];
  for (var k in querystring) {
    var p = querystring[k];
    if (p.multiValue) {
      for (var i = 0; i < p.multiValue.length; i++) parts.push(k + '=' + p.multiValue[i].value);
    } else {
      parts.push(p.value === '' ? k : k + '=' + p.value);
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}

function handler(event) {
  var req = event.request;
  var uri = req.uri;
  var host = req.headers.host ? req.headers.host.value : APEX;

  if (host !== APEX) {
    return redirect('https://' + APEX + uri + qs(req.querystring), 301);
  }

  var r = REDIRECTS[uri];
  if (r) return redirect(r[0] + qs(req.querystring), r[1]);

  if (uri.endsWith('/')) {
    req.uri = uri + 'index.html';
  } else if (uri.lastIndexOf('.') < uri.lastIndexOf('/')) {
    // No extension: a page. Send /products to /products/ like Next's trailingSlash.
    return redirect(uri + '/' + qs(req.querystring), 301);
  }
  return req;
}
`),
    });

    // Long cache for Next's content-hashed assets; everything else revalidates.
    const immutableCachePolicy = new cloudfront.CachePolicy(this, 'ImmutableCachePolicy', {
      defaultTtl: cdk.Duration.days(365),
      minTtl: cdk.Duration.days(365),
      maxTtl: cdk.Duration.days(365),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(bucket);

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: s3Origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
        functionAssociations: [
          { function: routerFn, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
      },
      additionalBehaviors: {
        '/_next/static/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: immutableCachePolicy,
          compress: true,
        },
      },
      // With OAC and no ListBucket permission, S3 answers a missing key with 403.
      errorResponses: [
        { httpStatus: 403, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: cdk.Duration.minutes(1) },
        { httpStatus: 404, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: cdk.Duration.minutes(1) },
      ],
      domainNames: [domain, wwwDomain],
      certificate,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    if (zone) {
      for (const [id, recordName] of [
        ['Apex', domain],
        ['Www', wwwDomain],
      ] as const) {
        const target = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution));
        new route53.ARecord(this, `${id}A`, { zone, recordName, target });
        new route53.AaaaRecord(this, `${id}Aaaa`, { zone, recordName, target });
      }
    }

    // Uploads the Next.js static export. Build it first (see ../deploy.sh).
    new s3deploy.BucketDeployment(this, 'Deployment', {
      sources: [s3deploy.Source.asset(path.join(__dirname, '../../site/out'))],
      destinationBucket: bucket,
      distribution,
      distributionPaths: ['/*'],
      memoryLimit: 512,
    });

    new cdk.CfnOutput(this, 'SiteUrl', { value: `https://${domain}` });
    new cdk.CfnOutput(this, 'DistributionDomain', { value: distribution.distributionDomainName });
  }
}
