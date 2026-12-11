#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { PrintedIn3dStack } from '../lib/printedin3d-stack';

const app = new cdk.App();

// Set "domain" in cdk.json context, or override: cdk deploy -c domain=printedin3d.org
const domain = app.node.tryGetContext('domain') as string | undefined;
if (!domain) throw new Error('Set the "domain" context value in cdk/cdk.json');

// Domains whose DNS is hosted outside Route 53 (records are added by hand).
const externalDns = (app.node.tryGetContext('externalDnsDomains') as string[] | undefined) ?? [];

new PrintedIn3dStack(app, 'PrintedIn3dStack', {
  env: { account: '320326036945', region: 'us-east-1' },
  domain,
  route53: !externalDns.includes(domain),
});
