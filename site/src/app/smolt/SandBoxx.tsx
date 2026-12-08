'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

const COLS = 200;
const ROWS = 150;
const PIXEL = 4;

type ElementType =
  | 'empty' | 'sand' | 'dirt' | 'mud' | 'rock' | 'rockwall' | 'sandstone' | 'mudstone' | 'snow' |'gravel'| 'clay' | 'claysoil' | 'permafrost' | 'mycelium' | 'mulch' | 'basalt' | 'tuff' |'cinnabar'| 'limestone' | 'obsidian' | 'marble' | 'chalk' | 'ash' | 'salt' | 'sulfur'
  // Liquids
  |'water'| 'saltWater' | 'lava' | 'acid' | 'oil' | 'lampOil' | 'foam' | 'mercury' | 'honey' | 'blood' | 'slime' | 'milk' | 'poison' | 'soda' | 'juice' | 'vinegar' | 'alcohol' | 'soap' | 'bleach' | 'dye' | 'ink' | 'vaccine' | 'antidote' | 'sap' | 'caramel' | 'molasses' | 'ketchup' | 'mayo' | 'liquidHydrogen' | 'liquidNitrogen' | 'glue' | 'cement'
  // Gases
  |'fire'| 'smoke' | 'steam' | 'spark' | 'plasma' | 'ember'
  // Life - plants
  | 'plant' | 'grass' | 'algae' | 'sapling' | 'cactus' | 'kelp' | 'coral' | 'vine' | 'bambooPlant' | 'lichen' | 'petal'
  // Life - seeds/spores
  | 'cell' | 'seeds' | 'pollen' | 'flowerSeed' | 'mushroomSpore' | 'pinecone' | 'primordialSoup'
  // Life - animals
  | 'plague' | 'worm' | 'flea' | 'termite' | 'ant' | 'spider' | 'fly' | 'firefly' | 'bee' | 'stinkBug' | 'human' | 'bird' | 'rat' | 'frog' | 'fish' | 'slug' | 'snail' | 'bone'
  // Solids
  |'wall'| 'ice' | 'wood' | 'glass' | 'stainedGlass' | 'brick' | 'ruins' | 'adobe' | 'straw' | 'porcelain' | 'paper' | 'plastic' | 'cloth' | 'insulation' | 'sponge' | 'bambooSolid' | 'iron' | 'copper' | 'gold' | 'steel' | 'zinc' | 'silver' | 'tin' | 'lead' | 'nickel' | 'aluminum' | 'tungsten' | 'gallium' | 'dryIce' | 'skin' | 'metal' | 'concrete' | 'coal' | 'rubber' | 'crystal' | 'titanium' | 'diamond' | 'wax' | 'ceramic'
  // Gases (new set)
  | 'bubble' | 'ammonia' | 'acidGas' | 'dioxin' | 'smog' | 'stench' | 'fragrance' | 'ozone' |'cloud'| 'rainCloud' | 'snowCloud' | 'hailCloud' | 'thunderCloud' | 'acidCloud' | 'fireCloud' |'colorSmoke' | 'sprayPaint'
  // Legacy gases kept for compatibility
  |'nitrogen' | 'hydrogen' | 'oxygen' | 'co2' | 'methane' | 'chlorine' | 'helium' | 'neon' | 'argon' | 'propane' | 'toxic'
  // Powders
  | 'dust' | 'charcoal' | 'tinder' | 'sawdust' | 'incense' | 'sodium' | 'calcium' | 'potassium' | 'magnesium' | 'lye' | 'slag' | 'uranium' | 'goldCoin' | 'rust' | 'metalScrap' | 'glassShard' | 'bakedClay' | 'feather' | 'confetti' | 'glitter' | 'bead' | 'colorSand' | 'borax'
  // Legacy (kept for compatibility)
  | 'seed' | 'fungus' | 'moss' | 'flower' | 'bamboo'
  // Energy types
  | 'coldFire' | 'light' | 'laser' | 'radiation' | 'neutron' | 'proton' | 'electric' | 'lightning' | 'bless' | 'godRay' | 'heatRay' | 'freezeRay' | 'explosion' | 'cook' | 'incinerate' | 'roomTemp'
  // Food
  | 'meat' | 'foodSalt' | 'sugar' | 'flour' | 'egg' | 'yolk' | 'dough' | 'butter' | 'cheese' | 'chocolate' | 'grape' | 'spice' | 'herb' | 'lettuce' | 'pickle' | 'tomato' | 'sauce' | 'pumpkin' | 'corn' | 'potato' | 'yeast' | 'bread' | 'toast' | 'gingerbread' | 'wheat' | 'rice' | 'candy' | 'coffeeBean' | 'nut' | 'nutOil' | 'bakingSoda' | 'yogurt' | 'iceCream' | 'beans'
  // Special
  | 'grayGoo' | 'filler' | 'loopy' | 'virus' | 'randomness' | 'midasTouch';

interface Cell {
  type: ElementType;
  color: number;
  temp: number;
  updated: boolean;
  vel: number;
  life: number;
  lavaTimer?: number;
  // animal state
  dir?: number; // -1 or 1 horizontal direction
  energy?: number; // animal energy/hunger
}

function randInt(a: number, b: number) {
  return a + Math.floor(Math.random() * (b - a + 1));
}

function packRGBA(r: number, g: number, b: number, a = 255): number {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

function getBaseColor(type: ElementType): number {
  switch (type) {
    case 'sand':       return packRGBA(randInt(210,240), randInt(185,210), randInt(100,130));
    case 'dirt':       return packRGBA(randInt(100,130), randInt(65,85), randInt(30,50));
    case 'mud':        return packRGBA(randInt(80,110), randInt(55,75), randInt(30,50));
    case 'rock':       return packRGBA(randInt(100,130), randInt(100,130), randInt(100,130));
    case 'rockwall':   return packRGBA(randInt(80,110), randInt(80,110), randInt(80,110));
    case 'sandstone':  return packRGBA(randInt(190,220), randInt(155,180), randInt(90,120));
    case 'mudstone':   return packRGBA(randInt(110,140), randInt(85,110), randInt(55,75));
    case 'snow':       return packRGBA(randInt(220,255), randInt(230,255), randInt(240,255));
    case 'gravel':     return packRGBA(randInt(120,150), randInt(120,150), randInt(120,150));
    case 'clay':       return packRGBA(randInt(170,200), randInt(130,160), randInt(100,130));
    case 'claysoil':   return packRGBA(randInt(150,180), randInt(110,140), randInt(80,110));
    case 'permafrost': return packRGBA(randInt(160,190), randInt(190,220), randInt(210,240));
    case 'mycelium':   return packRGBA(randInt(130,160), randInt(100,130), randInt(140,170));
    case 'mulch':      return packRGBA(randInt(80,110), randInt(55,75), randInt(30,50));
    case 'basalt':     return packRGBA(randInt(40,70), randInt(40,70), randInt(40,70));
    case 'tuff':       return packRGBA(randInt(90,120), randInt(95,125), randInt(80,110));
    case 'cinnabar':   return packRGBA(randInt(180,220), randInt(30,60), randInt(20,50));
    case 'limestone':  return packRGBA(randInt(200,230), randInt(195,225), randInt(175,205));
    case 'obsidian':   return packRGBA(randInt(15,35), randInt(10,25), randInt(30,50));
    case 'marble':     return packRGBA(randInt(220,255), randInt(215,250), randInt(210,245));
    case 'chalk':      return packRGBA(randInt(230,255), randInt(230,255), randInt(220,250));
    case 'ash':        return packRGBA(randInt(150,180), randInt(150,180), randInt(145,175));
    case 'salt':       return packRGBA(randInt(230,255), randInt(235,255), randInt(235,255));
    case 'sulfur':     return packRGBA(randInt(200,240), randInt(190,220), randInt(20,50));
    case 'water':         return packRGBA(randInt(30,60), randInt(100,140), randInt(200,240), 200);
    case 'saltWater':     return packRGBA(randInt(40,70), randInt(120,160), randInt(190,230), 200);
    case 'lava':          return packRGBA(randInt(220,255), randInt(60,100), randInt(0,30));
    case 'acid':          return packRGBA(randInt(100,150), randInt(220,255), randInt(30,80), 200);
    case 'oil':           return packRGBA(randInt(40,70), randInt(35,60), randInt(20,40), 220);
    case 'lampOil':       return packRGBA(randInt(200,230), randInt(160,190), randInt(20,50), 220);
    case 'foam':          return packRGBA(randInt(220,255), randInt(230,255), randInt(240,255), 200);
    case 'mercury':       return packRGBA(randInt(170,200), randInt(175,205), randInt(180,210));
    case 'honey':         return packRGBA(randInt(200,240), randInt(150,180), randInt(10,40), 230);
    case 'blood':         return packRGBA(randInt(150,190), randInt(10,30), randInt(10,30), 220);
    case 'slime':         return packRGBA(randInt(60,100), randInt(180,220), randInt(60,100), 210);
    case 'milk':          return packRGBA(randInt(230,255), randInt(230,255), randInt(225,250), 240);
    case 'poison':        return packRGBA(randInt(80,120), randInt(180,220), randInt(80,120), 200);
    case 'soda':          return packRGBA(randInt(120,160), randInt(70,100), randInt(30,55), 210);
    case 'juice':         return packRGBA(randInt(220,255), randInt(120,160), randInt(10,40), 220);
    case 'vinegar':       return packRGBA(randInt(220,250), randInt(215,245), randInt(190,220), 200);
    case 'alcohol':       return packRGBA(randInt(200,240), randInt(230,255), randInt(240,255), 180);
    case 'soap':          return packRGBA(randInt(180,220), randInt(220,255), randInt(200,240), 210);
    case 'bleach':        return packRGBA(randInt(230,255), randInt(240,255), randInt(240,255), 200);
    case 'dye':           return packRGBA(randInt(180,255), randInt(20,200), randInt(20,255), 220);
    case 'ink':           return packRGBA(randInt(10,40), randInt(10,40), randInt(30,70), 240);
    case 'vaccine':       return packRGBA(randInt(160,200), randInt(220,255), randInt(160,200), 210);
    case 'antidote':      return packRGBA(randInt(100,150), randInt(200,240), randInt(220,255), 210);
    case 'sap':           return packRGBA(randInt(180,220), randInt(130,170), randInt(30,70), 230);
    case 'caramel':       return packRGBA(randInt(180,220), randInt(100,140), randInt(10,40), 240);
    case 'molasses':      return packRGBA(randInt(60,90), randInt(30,55), randInt(10,30), 250);
    case 'ketchup':       return packRGBA(randInt(180,220), randInt(20,50), randInt(10,30), 230);
    case 'mayo':          return packRGBA(randInt(240,255), randInt(235,250), randInt(200,230), 240);
    case 'liquidHydrogen':return packRGBA(randInt(180,220), randInt(230,255), randInt(240,255), 180);
    case 'liquidNitrogen':return packRGBA(randInt(150,190), randInt(200,240), randInt(240,255), 190);
    case 'glue':          return packRGBA(randInt(220,250), randInt(215,245), randInt(180,220), 230);
    case 'cement':        return packRGBA(randInt(150,180), randInt(150,180), randInt(145,175), 240);
    case 'fire':       return packRGBA(randInt(220,255), randInt(randInt(0,80),150), 0);
    case 'smoke':      return packRGBA(randInt(60,100), randInt(60,100), randInt(60,100), 180);
    case 'steam':      return packRGBA(randInt(180,220), randInt(200,240), randInt(220,255), 160);
    case 'spark':      return packRGBA(255, randInt(200,255), 0);
    case 'plasma':     return packRGBA(randInt(180,255), 0, randInt(180,255));
    case 'ember':      return packRGBA(randInt(200,240), randInt(80,130), randInt(0,20));
    // Life - plants
    case 'plant':      return packRGBA(randInt(20,60), randInt(140,200), randInt(20,60));
    case 'grass':      return packRGBA(randInt(40,80), randInt(160,210), randInt(30,70));
    case 'algae':      return packRGBA(randInt(20,60), randInt(150,200), randInt(80,130));
    case 'sapling':    return packRGBA(randInt(60,100), randInt(130,170), randInt(30,60));
    case 'cactus':     return packRGBA(randInt(30,70), randInt(120,160), randInt(30,60));
    case 'kelp':       return packRGBA(randInt(20,60), randInt(140,190), randInt(60,110));
    case 'coral':      return packRGBA(randInt(200,255), randInt(80,140), randInt(80,140));
    case 'vine':       return packRGBA(randInt(20,60), randInt(110,160), randInt(20,55));
    case 'bambooPlant':return packRGBA(randInt(80,130), randInt(170,220), randInt(40,80));
    case 'lichen':     return packRGBA(randInt(100,150), randInt(140,180), randInt(80,120));
    case 'petal':      return packRGBA(randInt(200,255), randInt(80,160), randInt(150,220));
    // Life - seeds/spores
    case 'cell':       return packRGBA(randInt(100,160), randInt(200,240), randInt(100,160));
    case 'seeds':      return packRGBA(randInt(160,200), randInt(130,160), randInt(60,90));
    case 'pollen':     return packRGBA(randInt(220,255), randInt(210,240), randInt(30,70));
    case 'flowerSeed': return packRGBA(randInt(200,240), randInt(100,150), randInt(150,200));
    case 'mushroomSpore': return packRGBA(randInt(160,200), randInt(120,160), randInt(160,200));
    case 'pinecone':   return packRGBA(randInt(100,140), randInt(70,100), randInt(30,60));
    case 'primordialSoup': return packRGBA(randInt(20,60), randInt(80,130), randInt(60,110), 220);
    // Life - animals
    case 'plague':     return packRGBA(randInt(60,100), randInt(180,220), randInt(30,70));
    case 'worm':       return packRGBA(randInt(180,220), randInt(100,140), randInt(80,120));
    case 'flea':       return packRGBA(randInt(60,90), randInt(40,70), randInt(20,50));
    case 'termite':    return packRGBA(randInt(200,240), randInt(160,200), randInt(100,140));
    case 'ant':        return packRGBA(randInt(140,180), randInt(20,50), randInt(10,40));
    case 'spider':     return packRGBA(randInt(30,60), randInt(20,50), randInt(20,50));
    case 'fly':        return packRGBA(randInt(50,80), randInt(50,80), randInt(50,80));
    case 'firefly':    return packRGBA(randInt(180,220), randInt(220,255), randInt(20,60));
    case 'bee':        return packRGBA(randInt(220,255), randInt(180,220), randInt(10,40));
    case 'stinkBug':   return packRGBA(randInt(60,100), randInt(80,120), randInt(40,70));
    case 'human':      return packRGBA(randInt(200,240), randInt(160,200), randInt(120,160));
    case 'bird':       return packRGBA(randInt(80,130), randInt(120,170), randInt(180,220));
    case 'rat':        return packRGBA(randInt(130,170), randInt(120,160), randInt(110,150));
    case 'frog':       return packRGBA(randInt(40,80), randInt(150,200), randInt(40,80));
    case 'fish':       return packRGBA(randInt(60,110), randInt(130,180), randInt(200,240));
    case 'slug':       return packRGBA(randInt(120,160), randInt(140,180), randInt(80,120));
    case 'snail':      return packRGBA(randInt(160,200), randInt(130,170), randInt(60,100));
    case 'bone':       return packRGBA(randInt(220,255), randInt(215,250), randInt(190,230));
    // Solids
    case 'wall':        return packRGBA(randInt(130,160), randInt(130,160), randInt(130,160));
    case 'ice':         return packRGBA(randInt(160,200), randInt(210,240), randInt(230,255), 220);
    case 'wood':        return packRGBA(randInt(100,140), randInt(70,100), randInt(30,60));
    case 'glass':       return packRGBA(randInt(180,220), randInt(220,255), randInt(230,255), 180);
    case 'stainedGlass':return packRGBA(randInt(180,255), randInt(80,200), randInt(80,255), 180);
    case 'brick':       return packRGBA(randInt(160,200), randInt(60,90), randInt(40,70));
    case 'ruins':       return packRGBA(randInt(100,140), randInt(90,120), randInt(80,110));
    case 'adobe':       return packRGBA(randInt(190,220), randInt(140,170), randInt(80,110));
    case 'straw':       return packRGBA(randInt(200,240), randInt(180,210), randInt(60,100));
    case 'porcelain':   return packRGBA(randInt(235,255), randInt(235,255), randInt(225,245));
    case 'paper':       return packRGBA(randInt(240,255), randInt(235,250), randInt(200,230));
    case 'plastic':     return packRGBA(randInt(60,200), randInt(160,255), randInt(160,255), 230);
    case 'cloth':       return packRGBA(randInt(150,220), randInt(80,180), randInt(80,200));
    case 'insulation':  return packRGBA(randInt(220,255), randInt(200,240), randInt(80,130));
    case 'sponge':      return packRGBA(randInt(200,240), randInt(180,220), randInt(20,60));
    case 'bambooSolid': return packRGBA(randInt(80,130), randInt(170,220), randInt(40,80));
    case 'iron':        return packRGBA(randInt(100,140), randInt(100,140), randInt(110,150));
    case 'copper':      return packRGBA(randInt(180,220), randInt(100,140), randInt(50,90));
    case 'gold':        return packRGBA(randInt(220,255), randInt(190,230), randInt(20,60));
    case 'steel':       return packRGBA(randInt(140,180), randInt(150,190), randInt(160,200));
    case 'zinc':        return packRGBA(randInt(160,200), randInt(170,210), randInt(170,210));
    case 'silver':      return packRGBA(randInt(200,230), randInt(205,235), randInt(210,240));
    case 'tin':         return packRGBA(randInt(190,220), randInt(195,225), randInt(195,225));
    case 'lead':        return packRGBA(randInt(80,110), randInt(80,110), randInt(90,120));
    case 'nickel':      return packRGBA(randInt(170,210), randInt(175,215), randInt(150,190));
    case 'aluminum':    return packRGBA(randInt(200,230), randInt(205,235), randInt(205,235));
    case 'tungsten':    return packRGBA(randInt(50,80), randInt(55,85), randInt(60,90));
    case 'gallium':     return packRGBA(randInt(160,200), randInt(200,240), randInt(220,255), 220);
    case 'dryIce':      return packRGBA(randInt(200,230), randInt(230,255), randInt(240,255), 200);
    case 'skin':        return packRGBA(randInt(200,240), randInt(160,200), randInt(120,160));
    case 'metal':       return packRGBA(randInt(150,190), randInt(155,195), randInt(160,200));
    case 'concrete':    return packRGBA(randInt(140,170), randInt(140,170), randInt(140,170));
    case 'coal':        return packRGBA(randInt(25,45), randInt(25,45), randInt(25,45));
    case 'rubber':      return packRGBA(randInt(30,60), randInt(30,60), randInt(30,60));
    case 'crystal':     return packRGBA(randInt(160,210), randInt(220,255), randInt(240,255), 200);
    case 'titanium':    return packRGBA(randInt(160,200), randInt(165,205), randInt(170,210));
    case 'diamond':     return packRGBA(randInt(180,220), randInt(230,255), randInt(240,255), 210);
    case 'wax':         return packRGBA(randInt(240,255), randInt(230,250), randInt(180,220));
    case 'ceramic':     return packRGBA(randInt(210,240), randInt(195,225), randInt(170,200));
    // Powders
    case 'dust':       return packRGBA(randInt(180,210), randInt(175,205), randInt(165,195));
    case 'charcoal':   return packRGBA(randInt(30,55), randInt(30,55), randInt(30,55));
    case 'tinder':     return packRGBA(randInt(160,200), randInt(120,160), randInt(60,100));
    case 'sawdust':    return packRGBA(randInt(200,230), randInt(170,200), randInt(100,140));
    case 'incense':    return packRGBA(randInt(140,180), randInt(80,120), randInt(160,200));
    case 'sodium':     return packRGBA(randInt(220,245), randInt(220,245), randInt(200,230));
    case 'calcium':    return packRGBA(randInt(230,255), randInt(225,250), randInt(210,240));
    case 'potassium':  return packRGBA(randInt(180,210), randInt(160,190), randInt(200,230));
    case 'magnesium':  return packRGBA(randInt(200,230), randInt(205,235), randInt(200,230));
    case 'lye':        return packRGBA(randInt(200,230), randInt(220,245), randInt(200,230));
    case 'slag':       return packRGBA(randInt(60,90), randInt(55,85), randInt(50,80));
    case 'uranium':    return packRGBA(randInt(60,100), randInt(180,220), randInt(40,80));
    case 'goldCoin':   return packRGBA(randInt(210,245), randInt(175,210), randInt(10,40));
    case 'rust':       return packRGBA(randInt(160,200), randInt(60,90), randInt(20,50));
    case 'metalScrap': return packRGBA(randInt(100,140), randInt(105,145), randInt(110,150));
    case 'glassShard': return packRGBA(randInt(180,220), randInt(220,255), randInt(230,255), 180);
    case 'bakedClay':  return packRGBA(randInt(180,215), randInt(110,145), randInt(60,90));
    case 'feather':    return packRGBA(randInt(230,255), randInt(230,255), randInt(225,255));
    case 'confetti':   return packRGBA(randInt(100,255), randInt(100,255), randInt(100,255));
    case 'glitter':    return packRGBA(randInt(180,255), randInt(180,255), randInt(180,255));
    case 'bead':       return packRGBA(randInt(80,220), randInt(80,220), randInt(80,220));
    case 'colorSand':  return packRGBA(randInt(150,255), randInt(80,200), randInt(80,200));
    case 'borax':      return packRGBA(randInt(210,240), randInt(230,255), randInt(210,240));
    case 'nitrogen':   return packRGBA(randInt(150,200), randInt(200,240), randInt(230,255), 150);
    case 'hydrogen':   return packRGBA(randInt(200,240), randInt(220,255), randInt(240,255), 120);
    case 'oxygen':     return packRGBA(randInt(180,220), randInt(220,255), randInt(240,255), 130);
    case 'co2':        return packRGBA(randInt(150,190), randInt(150,190), randInt(160,200), 140);
    case 'methane':    return packRGBA(randInt(160,200), randInt(200,240), randInt(160,200), 130);
    case 'chlorine':   return packRGBA(randInt(160,200), randInt(210,240), randInt(80,120), 150);
    case 'helium':     return packRGBA(randInt(220,255), randInt(240,255), randInt(200,240), 100);
    case 'neon':       return packRGBA(randInt(240,255), randInt(80,130), randInt(80,130), 160);
    case 'argon':      return packRGBA(randInt(160,200), randInt(160,200), randInt(220,255), 130);
    case 'propane':    return packRGBA(randInt(180,220), randInt(200,240), randInt(180,220), 130);
    case 'toxic':      return packRGBA(randInt(80,120), randInt(180,220), randInt(30,70), 160);
    // New gases
    case 'bubble':      return packRGBA(randInt(180,220), randInt(220,255), randInt(240,255), 80);
    case 'ammonia':     return packRGBA(randInt(180,220), randInt(230,255), randInt(180,220), 140);
    case 'acidGas':     return packRGBA(randInt(100,150), randInt(220,255), randInt(30,80), 150);
    case 'dioxin':      return packRGBA(randInt(60,100), randInt(80,120), randInt(40,80), 160);
    case 'smog':        return packRGBA(randInt(80,120), randInt(80,110), randInt(60,90), 180);
    case 'stench':      return packRGBA(randInt(100,140), randInt(120,160), randInt(20,60), 160);
    case 'fragrance':   return packRGBA(randInt(220,255), randInt(150,200), randInt(200,255), 120);
    case 'ozone':       return packRGBA(randInt(100,150), randInt(180,220), randInt(240,255), 140);
    case 'cloud':       return packRGBA(randInt(220,255), randInt(225,255), randInt(230,255), 200);
    case 'rainCloud':   return packRGBA(randInt(100,140), randInt(120,160), randInt(160,200), 210);
    case 'snowCloud':   return packRGBA(randInt(200,230), randInt(210,240), randInt(230,255), 200);
    case 'hailCloud':   return packRGBA(randInt(140,180), randInt(160,200), randInt(200,240), 210);
    case 'thunderCloud':return packRGBA(randInt(40,80), randInt(40,80), randInt(60,100), 220);
    case 'acidCloud':   return packRGBA(randInt(80,130), randInt(180,220), randInt(40,80), 200);
    case 'fireCloud':   return packRGBA(randInt(200,255), randInt(80,140), randInt(10,50), 200);
    case 'colorSmoke':  return packRGBA(randInt(100,255), randInt(50,200), randInt(100,255), 170);
    case 'sprayPaint':  { const h = Math.random(); const r2 = Math.round(Math.abs(Math.sin(h*6.28+0))*255); const g2 = Math.round(Math.abs(Math.sin(h*6.28+2.09))*255); const b2 = Math.round(Math.abs(Math.sin(h*6.28+4.19))*255); return packRGBA(r2,g2,b2,200); }
    // Energy types
    case 'coldFire':    return packRGBA(randInt(0,80), randInt(100,200), randInt(200,255), 200);
    case 'light':       return packRGBA(randInt(240,255), randInt(240,255), randInt(180,255), 220);
    case 'laser':       return packRGBA(255, randInt(0,30), randInt(0,30), 230);
    case 'radiation':   return packRGBA(randInt(80,160), randInt(200,255), randInt(0,60), 200);
    case 'neutron':     return packRGBA(randInt(180,220), randInt(180,220), randInt(240,255), 200);
    case 'proton':      return packRGBA(randInt(200,255), randInt(100,160), randInt(0,40), 200);
    case 'electric':    return packRGBA(randInt(200,255), randInt(220,255), randInt(0,80), 220);
    case 'lightning':   return packRGBA(randInt(220,255), randInt(220,255), randInt(100,200), 240);
    case 'bless':       return packRGBA(randInt(220,255), randInt(200,240), randInt(100,180), 200);
    case 'godRay':      return packRGBA(randInt(240,255), randInt(220,255), randInt(100,160), 210);
    case 'heatRay':     return packRGBA(randInt(220,255), randInt(60,120), randInt(0,30), 220);
    case 'freezeRay':   return packRGBA(randInt(100,180), randInt(200,255), randInt(240,255), 220);
    case 'explosion':   return packRGBA(randInt(220,255), randInt(100,180), randInt(0,40), 230);
    case 'cook':        return packRGBA(randInt(200,240), randInt(140,200), randInt(40,100), 200);
    case 'incinerate':  return packRGBA(randInt(200,255), randInt(40,100), randInt(0,20), 230);
    case 'roomTemp':    return packRGBA(randInt(100,160), randInt(180,220), randInt(200,240), 160);
    // Legacy
    case 'wood':       return packRGBA(randInt(100,140), randInt(70,100), randInt(30,60));
    case 'seed':       return packRGBA(randInt(160,200), randInt(130,160), randInt(60,90));
    case 'fungus':     return packRGBA(randInt(160,200), randInt(120,160), randInt(160,200));
    case 'moss':       return packRGBA(randInt(40,80), randInt(100,140), randInt(30,70));
    case 'flower':     return packRGBA(randInt(200,255), randInt(80,160), randInt(150,220));
    case 'bamboo':     return packRGBA(randInt(80,130), randInt(170,220), randInt(40,80));
    // Food
    case 'meat':        return packRGBA(randInt(180,220), randInt(40,80), randInt(40,80));
    case 'foodSalt':    return packRGBA(randInt(230,255), randInt(235,255), randInt(235,255));
    case 'sugar':       return packRGBA(randInt(240,255), randInt(240,255), randInt(230,250));
    case 'flour':       return packRGBA(randInt(235,255), randInt(230,250), randInt(215,240));
    case 'egg':         return packRGBA(randInt(240,255), randInt(235,250), randInt(200,225));
    case 'yolk':        return packRGBA(randInt(230,255), randInt(180,220), randInt(10,40));
    case 'dough':       return packRGBA(randInt(220,245), randInt(195,220), randInt(150,180));
    case 'butter':      return packRGBA(randInt(240,255), randInt(210,240), randInt(80,120));
    case 'cheese':      return packRGBA(randInt(230,255), randInt(190,220), randInt(40,80));
    case 'chocolate':   return packRGBA(randInt(60,100), randInt(30,60), randInt(10,30));
    case 'grape':       return packRGBA(randInt(100,150), randInt(20,60), randInt(140,190));
    case 'spice':       return packRGBA(randInt(180,220), randInt(60,100), randInt(20,50));
    case 'herb':        return packRGBA(randInt(30,70), randInt(150,200), randInt(30,70));
    case 'lettuce':     return packRGBA(randInt(60,110), randInt(180,230), randInt(50,100));
    case 'pickle':      return packRGBA(randInt(80,130), randInt(160,210), randInt(40,80));
    case 'tomato':      return packRGBA(randInt(200,240), randInt(30,70), randInt(20,50));
    case 'sauce':       return packRGBA(randInt(190,230), randInt(40,80), randInt(20,50));
    case 'pumpkin':     return packRGBA(randInt(220,255), randInt(120,160), randInt(10,40));
    case 'corn':        return packRGBA(randInt(230,255), randInt(210,240), randInt(20,60));
    case 'potato':      return packRGBA(randInt(190,220), randInt(160,190), randInt(90,130));
    case 'yeast':       return packRGBA(randInt(200,230), randInt(180,210), randInt(100,140));
    case 'bread':       return packRGBA(randInt(190,220), randInt(140,170), randInt(60,90));
    case 'toast':       return packRGBA(randInt(160,200), randInt(110,150), randInt(40,70));
    case 'gingerbread': return packRGBA(randInt(150,190), randInt(90,130), randInt(30,60));
    case 'wheat':       return packRGBA(randInt(210,240), randInt(180,210), randInt(60,100));
    case 'rice':        return packRGBA(randInt(235,255), randInt(235,255), randInt(220,245));
    case 'candy':       return packRGBA(randInt(200,255), randInt(50,200), randInt(100,255));
    case 'coffeeBean':  return packRGBA(randInt(60,90), randInt(35,60), randInt(15,35));
    case 'nut':         return packRGBA(randInt(140,180), randInt(90,130), randInt(40,70));
    case 'nutOil':      return packRGBA(randInt(200,230), randInt(160,190), randInt(40,80), 220);
    case 'bakingSoda':  return packRGBA(randInt(220,245), randInt(230,250), randInt(225,245));
    case 'yogurt':      return packRGBA(randInt(240,255), randInt(240,255), randInt(230,250));
    case 'iceCream':    return packRGBA(randInt(240,255), randInt(220,245), randInt(180,220));
    case 'beans':       return packRGBA(randInt(130,170), randInt(70,110), randInt(40,70));
    // Special
    case 'grayGoo':    return packRGBA(randInt(100,150), randInt(100,150), randInt(100,150), 230);
    case 'filler':     return packRGBA(128, 0, 200, 220);
    case 'loopy':      return packRGBA(randInt(220,255), randInt(80,160), randInt(180,240), 220);
    case 'virus':      return packRGBA(randInt(140,200), randInt(0,40), randInt(140,200), 230);
    case 'randomness': return packRGBA(randInt(20,80), randInt(160,220), randInt(160,220), 210);
    case 'midasTouch': return packRGBA(randInt(220,255), randInt(180,230), randInt(0,40), 240);
    default:           return packRGBA(0, 0, 0, 0);
  }
}

interface ElementDef {
  type: ElementType;
  label: string;
  color: string;
}

const CATEGORIES: { name: string; elements: ElementDef[] }[] = [
  {
    name: 'Land',
    elements: [
      { type: 'sand', label: 'Sand', color: '#d4b483' },
      { type: 'dirt', label: 'Dirt', color: '#7a4a28' },
      { type: 'mud', label: 'Mud', color: '#5a3a1a' },
      { type: 'rock', label: 'Rock', color: '#888' },
      { type: 'rockwall', label: 'RockWall', color: '#666' },
      { type: 'sandstone', label: 'Sandstone', color: '#c8a060' },
      { type: 'mudstone', label: 'Mudstone', color: '#7a5a38' },
      { type: 'snow', label: 'Snow', color: '#e8f0ff' },
      { type: 'gravel', label: 'Gravel', color: '#999' },
      { type: 'clay', label: 'Clay', color: '#b08060' },
      { type: 'claysoil', label: 'ClaySoil', color: '#987050' },
      { type: 'permafrost', label: 'Permafrost', color: '#a0c8d8' },
      { type: 'mycelium', label: 'Mycelium', color: '#9070a0' },
      { type: 'mulch', label: 'Mulch', color: '#604020' },
      { type: 'basalt', label: 'Basalt', color: '#303030' },
      { type: 'tuff', label: 'Tuff', color: '#607050' },
      { type: 'cinnabar', label: 'Cinnabar', color: '#cc2020' },
      { type: 'limestone', label: 'Limestone', color: '#c8c0a0' },
    ],
  },
  {
    name: 'Liquids',
    elements: [
      { type: 'water',          label: 'Water',          color: '#2060c8' },
      { type: 'saltWater',      label: 'SaltWater',      color: '#2878b0' },
      { type: 'lava',           label: 'Magma',          color: '#e04010' },
      { type: 'slime',          label: 'Slime',          color: '#40b040' },
      { type: 'cement',         label: 'Cement',         color: '#909090' },
      { type: 'oil',            label: 'Oil',            color: '#302010' },
      { type: 'lampOil',        label: 'LampOil',        color: '#c89820' },
      { type: 'foam',           label: 'Foam',           color: '#d0e8f8' },
      { type: 'acid',           label: 'Acid',           color: '#60e020' },
      { type: 'glue',           label: 'Glue',           color: '#d8d0a0' },
      { type: 'soda',           label: 'Soda',           color: '#8B4513' },
      { type: 'juice',          label: 'Juice',          color: '#e07010' },
      { type: 'milk',           label: 'Milk',           color: '#f0f0e8' },
      { type: 'vinegar',        label: 'Vinegar',        color: '#d8d0b0' },
      { type: 'alcohol',        label: 'Alcohol',        color: '#c0e8f8' },
      { type: 'soap',           label: 'Soap',           color: '#80d8c0' },
      { type: 'bleach',         label: 'Bleach',         color: '#e8f8f8' },
      { type: 'dye',            label: 'Dye',            color: '#a020e0' },
      { type: 'ink',            label: 'Ink',            color: '#101030' },
      { type: 'mercury',        label: 'Mercury',        color: '#b0b8c0' },
      { type: 'blood',          label: 'Blood',          color: '#880010' },
      { type: 'vaccine',        label: 'Vaccine',        color: '#80d880' },
      { type: 'poison',         label: 'Poison',         color: '#50b050' },
      { type: 'antidote',       label: 'Antidote',       color: '#40c0e0' },
      { type: 'honey',          label: 'Honey',          color: '#c89010' },
      { type: 'sap',            label: 'Sap',            color: '#b08020' },
      { type: 'caramel',        label: 'Caramel',        color: '#b06010' },
      { type: 'molasses',       label: 'Molasses',       color: '#3a1e08' },
      { type: 'ketchup',        label: 'Ketchup',        color: '#b01010' },
      { type: 'mayo',           label: 'Mayo',           color: '#f0ead0' },
      { type: 'liquidHydrogen', label: 'LiquidHydrogen', color: '#a0d8f8' },
      { type: 'liquidNitrogen', label: 'LiquidNitrogen', color: '#80b8e8' },
    ],
  },
  {
    name: 'Life',
    elements: [
      // Row 1 - plants & microbes
      { type: 'plant',       label: 'Plant',       color: '#208020' },
      { type: 'grass',       label: 'Grass',       color: '#30a030' },
      { type: 'algae',       label: 'Algae',       color: '#208060' },
      { type: 'cell',        label: 'Cell',        color: '#40c040' },
      { type: 'plague',      label: 'Plague',      color: '#804000' },
      // Row 1 - small animals
      { type: 'worm',        label: 'Worm',        color: '#c06040' },
      { type: 'flea',        label: 'Flea',        color: '#403020' },
      { type: 'termite',     label: 'Termite',     color: '#c0a060' },
      { type: 'ant',         label: 'Ant',         color: '#802010' },
      { type: 'spider',      label: 'Spider',      color: '#201010' },
      { type: 'fly',         label: 'Fly',         color: '#404040' },
      { type: 'firefly',     label: 'Firefly',     color: '#b0d010' },
      // Row 2 - insects & creatures
      { type: 'bee',         label: 'Bee',         color: '#d0b010' },
      { type: 'stinkBug',    label: 'StinkBug',    color: '#405030' },
      { type: 'human',       label: 'Human',       color: '#d0a070' },
      { type: 'bird',        label: 'Bird',        color: '#5080c0' },
      { type: 'rat',         label: 'Rat',         color: '#807060' },
      { type: 'frog',        label: 'Frog',        color: '#30a030' },
      { type: 'fish',        label: 'Fish',        color: '#4080c0' },
      { type: 'slug',        label: 'Slug',        color: '#708050' },
      { type: 'snail',       label: 'Snail',       color: '#a08040' },
      { type: 'bone',        label: 'Bone',        color: '#e0d8b0' },
      // Row 3 - plants & seeds
      { type: 'sapling',     label: 'Sapling',     color: '#508030' },
      { type: 'pinecone',    label: 'Pinecone',    color: '#704820' },
      { type: 'cactus',      label: 'Cactus',      color: '#308030' },
      { type: 'kelp',        label: 'Kelp',        color: '#208050' },
      { type: 'coral',       label: 'Coral',       color: '#e06060' },
      { type: 'seeds',       label: 'Seeds',       color: '#a08040' },
      { type: 'pollen',      label: 'Pollen',      color: '#d0d020' },
      { type: 'flowerSeed',  label: 'FlowerSeed',  color: '#c06090' },
      { type: 'petal',       label: 'Petal',       color: '#e080c0' },
      // Row 4 - more plants & special
      { type: 'vine',        label: 'Vine',        color: '#207020' },
      { type: 'bambooPlant', label: 'BambooPlant', color: '#60b040' },
      { type: 'mushroomSpore', label: 'MushroomSpore', color: '#a070a0' },
      { type: 'lichen',      label: 'Lichen',      color: '#708050' },
      { type: 'primordialSoup', label: 'PrimordialSoup', color: '#204830' },
    ],
  },
  {
    name: 'Powders',
    elements: [
      { type: 'concrete',   label: 'Concrete',   color: '#909090' },
      { type: 'dust',       label: 'Dust',       color: '#b0a898' },
      { type: 'ash',        label: 'Ash',        color: '#909090' },
      { type: 'charcoal',   label: 'Charcoal',   color: '#222222' },
      { type: 'tinder',     label: 'Tinder',     color: '#a07040' },
      { type: 'sawdust',    label: 'Sawdust',     color: '#c8a060' },
      { type: 'wax',        label: 'Wax',        color: '#f0e8a0' },
      { type: 'incense',    label: 'Incense',    color: '#8050a0' },
      { type: 'sodium',     label: 'Sodium',     color: '#d8d8c0' },
      { type: 'calcium',    label: 'Calcium',    color: '#e8e0d0' },
      { type: 'potassium',  label: 'Potassium',  color: '#b0a0c8' },
      { type: 'magnesium',  label: 'Magnesium',  color: '#c8c8c0' },
      { type: 'lye',        label: 'Lye',        color: '#c8e0c8' },
      { type: 'thermite',   label: 'Thermite',   color: '#c05010' },
      { type: 'slag',       label: 'Slag',       color: '#404040' },
      { type: 'sulfur',     label: 'Sulfur',     color: '#c8c010' },
      { type: 'uranium',    label: 'Uranium',    color: '#40b040' },
      { type: 'diamond',    label: 'Diamond',    color: '#80e8f8' },
      { type: 'goldCoin',   label: 'GoldCoin',   color: '#d0a010' },
      { type: 'rust',       label: 'Rust',       color: '#a03010' },
      { type: 'metalScrap', label: 'MetalScrap', color: '#707080' },
      { type: 'glassShard', label: 'GlassShard', color: '#a0d8f0' },
      { type: 'bakedClay',  label: 'BakedClay',  color: '#b07040' },
      { type: 'feather',    label: 'Feather',    color: '#e8e8e8' },
      { type: 'confetti',   label: 'Confetti',   color: '#e040e0' },
      { type: 'glitter',    label: 'Glitter',    color: '#f0d040' },
      { type: 'bead',       label: 'Bead',       color: '#4080e0' },
      { type: 'colorSand',  label: 'ColorSand',  color: '#e06080' },
      { type: 'borax',      label: 'Borax',      color: '#c0e8c0' },
    ],
  },
  {
    name: 'Solids',
    elements: [
      { type: 'wall',        label: 'Wall',        color: '#909090' },
      { type: 'ice',         label: 'Ice',         color: '#a0d0f0' },
      { type: 'wood',        label: 'Wood',        color: '#7a5020' },
      { type: 'glass',       label: 'Glass',       color: '#c0e8f8' },
      { type: 'stainedGlass',label: 'StainedGlass',color: '#e060e0' },
      { type: 'brick',       label: 'Brick',       color: '#a04030' },
      { type: 'ruins',       label: 'Ruins',       color: '#706050' },
      { type: 'adobe',       label: 'Adobe',       color: '#c09050' },
      { type: 'straw',       label: 'Straw',       color: '#d0b040' },
      { type: 'porcelain',   label: 'Porcelain',   color: '#f0f0e8' },
      { type: 'paper',       label: 'Paper',       color: '#f0ead0' },
      { type: 'plastic',     label: 'Plastic',     color: '#40c0e0' },
      { type: 'cloth',       label: 'Cloth',       color: '#9040a0' },
      { type: 'insulation',  label: 'Insulation',  color: '#e0c040' },
      { type: 'sponge',      label: 'Sponge',      color: '#d0b020' },
      { type: 'bambooSolid', label: 'Bamboo',      color: '#60b040' },
      { type: 'iron',        label: 'Iron',        color: '#707080' },
      { type: 'copper',      label: 'Copper',      color: '#b06030' },
      { type: 'gold',        label: 'Gold',        color: '#d0b010' },
      { type: 'steel',       label: 'Steel',       color: '#8090a0' },
      { type: 'zinc',        label: 'Zinc',        color: '#a0b0b0' },
      { type: 'silver',      label: 'Silver',      color: '#c8d0d8' },
      { type: 'tin',         label: 'Tin',         color: '#c0c8c8' },
      { type: 'lead',        label: 'Lead',        color: '#505060' },
      { type: 'nickel',      label: 'Nickel',      color: '#a0a880' },
      { type: 'aluminum',    label: 'Aluminum',    color: '#c8d0d0' },
      { type: 'tungsten',    label: 'Tungsten',    color: '#303840' },
      { type: 'gallium',     label: 'Gallium',     color: '#80c8e8' },
      { type: 'dryIce',      label: 'DryIce',      color: '#c0e8f8' },
      { type: 'skin',        label: 'Skin',        color: '#d0a070' },
    ],
  },
  {
    name: 'Energy',
    elements: [
      { type: 'fire',        label: 'Fire',        color: '#e04000' },
      { type: 'plasma',      label: 'Plasma',      color: '#c000c0' },
      { type: 'coldFire',    label: 'ColdFire',    color: '#0080ff' },
      { type: 'light',       label: 'Light',       color: '#fffff0' },
      { type: 'laser',       label: 'Laser',       color: '#ff0010' },
      { type: 'radiation',   label: 'Radiation',   color: '#40cc20' },
      { type: 'neutron',     label: 'Neutron',     color: '#a0b0ff' },
      { type: 'proton',      label: 'Proton',      color: '#ff8020' },
      { type: 'electric',    label: 'Electric',    color: '#ffe000' },
      { type: 'lightning',   label: 'Lightning',   color: '#e8e8ff' },
      { type: 'bless',       label: 'Bless',       color: '#ffd080' },
      { type: 'godRay',      label: 'GodRay',      color: '#fff0a0' },
      { type: 'heatRay',     label: 'HeatRay',     color: '#ff4010' },
      { type: 'freezeRay',   label: 'FreezeRay',   color: '#40d0ff' },
      { type: 'explosion',   label: 'Explosion',   color: '#ff6020' },
      { type: 'cook',        label: 'Cook',        color: '#c08040' },
      { type: 'incinerate',  label: 'Incinerate',  color: '#ff2060' },
      { type: 'roomTemp',    label: 'RoomTemp',    color: '#60a0c0' },
    ],
  },
  {
    name: 'Food',
    elements: [
      { type: 'meat',        label: 'Meat',        color: '#c03030' },
      { type: 'foodSalt',    label: 'Salt',        color: '#e8f0f0' },
      { type: 'sugar',       label: 'Sugar',       color: '#f8f8e8' },
      { type: 'flour',       label: 'Flour',       color: '#f0ead8' },
      { type: 'egg',         label: 'Egg',         color: '#f8f0d0' },
      { type: 'yolk',        label: 'Yolk',        color: '#e8b020' },
      { type: 'dough',       label: 'Dough',       color: '#d8c090' },
      { type: 'butter',      label: 'Butter',      color: '#f8d060' },
      { type: 'cheese',      label: 'Cheese',      color: '#e8c030' },
      { type: 'chocolate',   label: 'Chocolate',   color: '#4a2010' },
      { type: 'grape',       label: 'Grape',       color: '#7020a0' },
      { type: 'spice',       label: 'Spice',       color: '#c04010' },
      { type: 'herb',        label: 'Herb',        color: '#208030' },
      { type: 'lettuce',     label: 'Lettuce',     color: '#40b040' },
      { type: 'pickle',      label: 'Pickle',      color: '#50a030' },
      { type: 'tomato',      label: 'Tomato',      color: '#d02020' },
      { type: 'sauce',       label: 'Sauce',       color: '#c03020' },
      { type: 'pumpkin',     label: 'Pumpkin',     color: '#e07010' },
      { type: 'corn',        label: 'Corn',        color: '#e8d020' },
      { type: 'potato',      label: 'Potato',      color: '#b09060' },
      { type: 'yeast',       label: 'Yeast',       color: '#c0a060' },
      { type: 'bread',       label: 'Bread',       color: '#c08040' },
      { type: 'toast',       label: 'Toast',       color: '#a06030' },
      { type: 'gingerbread', label: 'Gingerbread', color: '#905020' },
      { type: 'wheat',       label: 'Wheat',       color: '#d0b040' },
      { type: 'rice',        label: 'Rice',        color: '#f0f0d8' },
      { type: 'candy',       label: 'Candy',       color: '#e040c0' },
      { type: 'coffeeBean',  label: 'CoffeeBean',  color: '#402010' },
      { type: 'nut',         label: 'Nut',         color: '#906030' },
      { type: 'nutOil',      label: 'NutOil',      color: '#c09030' },
      { type: 'bakingSoda',  label: 'BakingSoda',  color: '#d8e8d8' },
      { type: 'yogurt',      label: 'Yogurt',      color: '#f0f0e8' },
      { type: 'iceCream',    label: 'IceCream',    color: '#f8e8c0' },
      { type: 'beans',       label: 'Beans',       color: '#804030' },
    ],
  },
  {
    name: 'Special',
    elements: [
      { type: 'grayGoo',    label: 'Gray Goo',    color: '#888888' },
      { type: 'filler',     label: 'Filler',      color: '#7020c0' },
      { type: 'loopy',      label: 'Loopy',       color: '#e050c0' },
      { type: 'virus',      label: 'Virus',       color: '#8800aa' },
      { type: 'randomness', label: 'Randomness',  color: '#20a0a0' },
      { type: 'midasTouch', label: 'Midas Touch', color: '#d0a000' },
    ],
  },
  {
    name: 'Gases',
    elements: [
      { type: 'steam',        label: 'Steam',        color: '#b0c8e0' },
      { type: 'smoke',        label: 'Smoke',        color: '#505050' },
      { type: 'hydrogen',     label: 'Hydrogen',     color: '#c0e0ff' },
      { type: 'oxygen',       label: 'Oxygen',       color: '#c0e8ff' },
      { type: 'nitrogen',     label: 'Nitrogen',     color: '#80b0e0' },
      { type: 'helium',       label: 'Helium',       color: '#f0f8c0' },
      { type: 'co2',          label: 'CarbonDioxide',color: '#909090' },
      { type: 'bubble',       label: 'Bubble',       color: '#c0f0ff' },
      { type: 'ammonia',      label: 'Ammonia',      color: '#b0e8b0' },
      { type: 'propane',      label: 'Propane',      color: '#b0d0b0' },
      { type: 'methane',      label: 'Methane',      color: '#90c090' },
      { type: 'acidGas',      label: 'AcidGas',      color: '#60e020' },
      { type: 'dioxin',       label: 'Dioxin',       color: '#405030' },
      { type: 'chlorine',     label: 'Chlorine',     color: '#a0d060' },
      { type: 'neon',         label: 'Neon',         color: '#f05050' },
      { type: 'smog',         label: 'Smog',         color: '#505040' },
      { type: 'stench',       label: 'Stench',       color: '#708020' },
      { type: 'fragrance',    label: 'Fragrance',    color: '#e090e0' },
      { type: 'ozone',        label: 'Ozone',        color: '#60b0f0' },
      { type: 'cloud',        label: 'Cloud',        color: '#d8e8f8' },
      { type: 'rainCloud',    label: 'RainCloud',    color: '#607090' },
      { type: 'snowCloud',    label: 'SnowCloud',    color: '#c0d8f0' },
      { type: 'hailCloud',    label: 'HailCloud',    color: '#8090b0' },
      { type: 'thunderCloud', label: 'ThunderCloud', color: '#303050' },
      { type: 'acidCloud',    label: 'AcidCloud',    color: '#50a030' },
      { type: 'fireCloud',    label: 'FireCloud',    color: '#c04010' },
      { type: 'colorSmoke',   label: 'ColorSmoke',   color: '#a030c0' },
      { type: 'sprayPaint',   label: 'SprayPaint',   color: '#ff80ff' },
    ],
  },
];

type ToolType = 'draw' | 'erase' | 'drag' | 'heat' | 'cool';

function makeCell(type: ElementType): Cell {
  return {
    type,
    color: getBaseColor(type),
    temp: type === 'lava' ? 1200 : type === 'fire' ? 800 : type === 'ice' || type === 'snow' || type === 'permafrost' || type === 'dryIce' ? -10 : 20,
    updated: false,
    vel: 0,
    life: type === 'fire' ? randInt(20, 60) : type === 'smoke' ? randInt(30, 80) : type === 'steam' ? randInt(20, 50) : type === 'ember' ? randInt(15, 40) : type === 'colorSmoke' ? randInt(40, 100) : type === 'sprayPaint' ? randInt(20, 50) : type === 'bubble' ? randInt(15, 40) : (['coldFire','light','laser','radiation','neutron','proton','electric','lightning','bless','godRay','heatRay','freezeRay','explosion','cook','incinerate','roomTemp'] as ElementType[]).includes(type) ? randInt(5, 15) : 0,
    lavaTimer: type === 'lava' ? 0 : undefined,
    dir: (type === 'worm' || type === 'flea' || type === 'termite' || type === 'ant' || type === 'spider' || type === 'fly' || type === 'firefly' || type === 'bee' || type === 'stinkBug' || type === 'human' || type === 'bird' || type === 'rat' || type === 'frog' || type === 'fish' || type === 'slug' || type === 'snail') ? (Math.random() < 0.5 ? 1 : -1) : undefined,
    energy: (type === 'human' || type === 'rat' || type === 'bird' || type === 'frog' || type === 'fish') ? 100 : undefined,
  };
}

function emptyCell(): Cell {
  return { type: 'empty', color: 0, temp: 20, updated: false, vel: 0, life: 0 };
}

function isSolid(t: ElementType) {
  return ['rock','rockwall','sandstone','mudstone','basalt','tuff','limestone','obsidian','marble','chalk','brick','concrete','metal','glass','ice','wood','coal','permafrost','rubber','crystal','titanium','copper','gold','diamond','wax','ceramic','bone','sapling','bambooPlant','wall','stainedGlass','ruins','adobe','straw','porcelain','paper','plastic','cloth','insulation','sponge','bambooSolid','iron','steel','zinc','silver','tin','lead','nickel','aluminum','tungsten','gallium','dryIce','skin'].includes(t);
}
function isPowder(t: ElementType) {
  return ['sand','dirt','mud','gravel','clay','claysoil','mycelium','mulch','cinnabar','snow','seed','fungus','moss','grass','ash','salt','sulfur','flower','algae','pollen','mushroomSpore','pinecone','seeds','flowerSeed','petal','lichen',
    'dust','charcoal','tinder','sawdust','incense','sodium','calcium','potassium','magnesium','lye','slag','uranium','goldCoin','rust','metalScrap','glassShard','bakedClay','feather','confetti','glitter','bead','colorSand','borax',
    'grayGoo','filler','loopy','virus','randomness','midasTouch'].includes(t);
}
function isLiquid(t: ElementType) {
  return ['water','saltWater','lava','acid','oil','lampOil','foam','mercury','honey','blood','slime','milk','poison','soda','juice','vinegar','alcohol','soap','bleach','dye','ink','vaccine','antidote','sap','caramel','molasses','ketchup','mayo','liquidHydrogen','liquidNitrogen','glue','cement','primordialSoup'].includes(t);
}
function isGas(t: ElementType) {
  return ['smoke','steam','fire','spark','plasma','ember','nitrogen','hydrogen','oxygen','co2','methane','chlorine','helium','neon','argon','propane','toxic',
    'bubble','ammonia','acidGas','dioxin','smog','stench','fragrance','ozone','cloud','rainCloud','snowCloud','hailCloud','thunderCloud','acidCloud','fireCloud','colorSmoke','sprayPaint',
    'coldFire','light','laser','radiation','neutron','proton','electric','lightning','bless','godRay','heatRay','freezeRay','explosion','cook','incinerate','roomTemp'].includes(t);
}
function isAnimal(t: ElementType) {
  return ['worm','flea','termite','ant','spider','fly','firefly','bee','stinkBug','human','bird','rat','frog','fish','slug','snail','plague','cell'].includes(t);
}
function isFood(t: ElementType) {
  return ['meat','foodSalt','sugar','flour','egg','yolk','dough','butter','cheese','chocolate','grape','spice','herb','lettuce','pickle','tomato','sauce','pumpkin','corn','potato','yeast','bread','toast','gingerbread','wheat','rice','candy','coffeeBean','nut','nutOil','bakingSoda','yogurt','iceCream','beans'].includes(t);
}
function isFlammable(t: ElementType) {
  return ['wood','plant','seed','oil','coal','methane','hydrogen','mulch','moss','mycelium','grass','cactus','vine','flower','bamboo','wax','propane','algae','sapling','bambooPlant','kelp','petal','seeds','flowerSeed','mushroomSpore','lichen','straw','paper','cloth','bambooSolid'].includes(t);
}
function isEmpty(t: ElementType) { return t === 'empty'; }

// ── Heat transformations ──────────────────────────────────────────────────────
function applyHeat(cell: Cell, grid: Cell[][], r: number, c: number): Cell | null {
  const t = cell.type;
  const newTemp = Math.min(cell.temp + 80, 2000);
  if (t === 'ice' || t === 'permafrost') return { ...makeCell('water'), temp: 20 };
  if (t === 'snow') return { ...makeCell('water'), temp: 20 };
  if (t === 'water') return { ...makeCell('steam'), temp: 120 };
  if (t === 'saltWater') return { ...makeCell('salt'), temp: 20 };
  if (t === 'rock' || t === 'rockwall' || t === 'basalt' || t === 'obsidian') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'sandstone' || t === 'limestone' || t === 'marble' || t === 'chalk') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'grass' || t === 'plant' || t === 'moss' || t === 'vine' || t === 'flower' || t === 'algae' || t === 'kelp' || t === 'lichen' || t === 'petal') return { ...makeCell('fire'), temp: 800 };
  if (t === 'wood' || t === 'bamboo' || t === 'cactus' || t === 'sapling' || t === 'bambooPlant') return { ...makeCell('fire'), temp: 800 };
  if (t === 'coal') return { ...makeCell('fire'), temp: 800 };
  if (t === 'wax') return { ...makeCell('oil'), temp: 80 };
  if (t === 'sand') return { ...makeCell('glass'), temp: 20 };
  if (t === 'dirt' || t === 'mud' || t === 'clay' || t === 'claysoil') return { ...makeCell('ceramic'), temp: 20 };
  if (t === 'oil') return { ...makeCell('fire'), temp: 800 };
  if (t === 'lampOil') return { ...makeCell('fire'), temp: 800 };
  if (t === 'honey') return { ...makeCell('caramel'), temp: 80 };
  if (t === 'caramel') return { ...makeCell('smoke'), temp: 200 };
  if (t === 'sap') return { ...makeCell('smoke'), temp: 200 };
  if (t === 'molasses') return { ...makeCell('smoke'), temp: 200 };
  if (t === 'sulfur') return { ...makeCell('fire'), temp: 800 };
  if (t === 'copper' || t === 'gold' || t === 'iron' || t === 'tin' || t === 'lead' || t === 'zinc' || t === 'nickel' || t === 'aluminum') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'gallium') return { ...makeCell('lava'), temp: 400 }; // gallium melts at low temp
  if (t === 'steel' || t === 'tungsten') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'silver') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'concrete' || t === 'brick' || t === 'ceramic') return { ...makeCell('rock'), temp: 20 };
  if (t === 'wall') return { ...makeCell('rock'), temp: 20 };
  if (t === 'ruins') return { ...makeCell('ash'), temp: 20 };
  if (t === 'adobe') return { ...makeCell('ceramic'), temp: 20 };
  if (t === 'straw') return { ...makeCell('fire'), temp: 800 };
  if (t === 'paper') return { ...makeCell('fire'), temp: 800 };
  if (t === 'cloth') return { ...makeCell('fire'), temp: 800 };
  if (t === 'bambooSolid') return { ...makeCell('fire'), temp: 800 };
  if (t === 'plastic') return { ...makeCell('toxic'), temp: 200 }; // plastic burns into toxic fumes
  if (t === 'insulation') return { ...makeCell('toxic'), temp: 200 }; // insulation burns toxic
  if (t === 'sponge') return { ...makeCell('steam'), temp: 120 }; // sponge releases absorbed water
  if (t === 'porcelain') return { ...makeCell('rock'), temp: 20 }; // porcelain cracks into rock
  if (t === 'skin') return { ...makeCell('ash'), temp: 20 }; // skin burns to ash
  if (t === 'dryIce') return { ...makeCell('co2'), temp: 20 }; // dry ice sublimates to CO2
  if (t === 'wood') return { ...makeCell('fire'), temp: 800 };
  // Blood: becomes steam and drops colorful DNA particles
  if (t === 'blood') return { ...makeCell('steam'), temp: 150 };
  // Milk: curdles into solid chunks
  if (t === 'milk') return { ...makeCell('ash'), temp: 80 };
  // Soda: evaporates into CO2 bubbles
  if (t === 'soda') return { ...makeCell('co2'), temp: 80 };
  // Juice: evaporates into steam
  if (t === 'juice') return { ...makeCell('steam'), temp: 100 };
  // Alcohol: ignites
  if (t === 'alcohol') return { ...makeCell('fire'), temp: 800 };
  // Vinegar: evaporates into toxic gas
  if (t === 'vinegar') return { ...makeCell('toxic'), temp: 80 };
  // Soap: becomes foam
  if (t === 'soap') return { ...makeCell('foam'), temp: 80 };
  // Bleach: becomes toxic chlorine gas
  if (t === 'bleach') return { ...makeCell('chlorine'), temp: 80 };
  // Dye: evaporates into colorful plasma
  if (t === 'dye') return { ...makeCell('plasma'), temp: 200 };
  // Ink: evaporates into smoke
  if (t === 'ink') return { ...makeCell('smoke'), temp: 100 };
  // Vaccine: evaporates into steam
  if (t === 'vaccine') return { ...makeCell('steam'), temp: 100 };
  // Antidote: evaporates into steam
  if (t === 'antidote') return { ...makeCell('steam'), temp: 100 };
  // Poison: becomes toxic gas
  if (t === 'poison') return { ...makeCell('toxic'), temp: 80 };
  // Ketchup: burns into smoke
  if (t === 'ketchup') return { ...makeCell('smoke'), temp: 150 };
  // Mayo: burns into smoke
  if (t === 'mayo') return { ...makeCell('smoke'), temp: 150 };
  // Glue: hardens into solid
  if (t === 'glue') return { ...makeCell('glass'), temp: 20 };
  // Cement: hardens into concrete
  if (t === 'cement') return { ...makeCell('concrete'), temp: 20 };
  // LiquidHydrogen: becomes hydrogen gas
  if (t === 'liquidHydrogen') return { ...makeCell('hydrogen'), temp: 20 };
  // LiquidNitrogen: becomes nitrogen gas
  if (t === 'liquidNitrogen') return { ...makeCell('nitrogen'), temp: 20 };
  // Mercury: evaporates into toxic gas
  if (t === 'mercury') return { ...makeCell('toxic'), temp: 200 };
  // Foam: evaporates
  if (t === 'foam') return { ...makeCell('steam'), temp: 100 };
  if (isAnimal(t)) return { ...makeCell('bone'), temp: 20 };
  // New powder heat transforms
  if (t === 'dust') return { ...makeCell('ash'), temp: 20 };
  if (t === 'charcoal') return { ...makeCell('fire'), temp: 800 };
  if (t === 'tinder') return { ...makeCell('fire'), temp: 800 };
  if (t === 'sawdust') return { ...makeCell('fire'), temp: 800 };
  if (t === 'incense') return { ...makeCell('smoke'), temp: 100 };
  if (t === 'sodium') return { ...makeCell('fire'), temp: 800 };
  if (t === 'calcium') return { ...makeCell('steam'), temp: 120 };
  if (t === 'potassium') return { ...makeCell('fire'), temp: 800 };
  if (t === 'magnesium') return { ...makeCell('fire'), temp: 800 };
  if (t === 'lye') return { ...makeCell('steam'), temp: 120 };
  if (t === 'slag') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'uranium') return { ...makeCell('plasma'), temp: 2000 };
  if (t === 'goldCoin') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'rust') return { ...makeCell('ash'), temp: 20 };
  if (t === 'metalScrap') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'glassShard') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'bakedClay') return { ...makeCell('dust'), temp: 20 };
  if (t === 'feather') return { ...makeCell('fire'), temp: 800 };
  if (t === 'confetti') return { ...makeCell('fire'), temp: 800 };
  if (t === 'glitter') return { ...makeCell('spark'), temp: 20 };
  if (t === 'bead') return { ...makeCell('lava'), temp: 1200 };
  if (t === 'colorSand') return { ...makeCell('glass'), temp: 20 };
  if (t === 'borax') return { ...makeCell('steam'), temp: 120 };
  // Special elements — resist heat/cool
  if (t === 'grayGoo') return { ...makeCell('grayGoo'), temp: newTemp };
  if (t === 'filler') return { ...makeCell('filler'), temp: newTemp };
  if (t === 'loopy') return { ...makeCell('loopy'), temp: newTemp };
  if (t === 'virus') return { ...makeCell('virus'), temp: newTemp };
  if (t === 'randomness') return { ...makeCell('randomness'), temp: newTemp };
  if (t === 'midasTouch') return { ...makeCell('gold'), temp: newTemp };
  return { ...cell, temp: newTemp };
}

// ── Cool transformations ──────────────────────────────────────────────────────
function applyCool(cell: Cell): Cell | null {
  const t = cell.type;
  const newTemp = Math.max(cell.temp - 80, -100);
  if (t === 'lava') return { ...makeCell('rock'), temp: 20 };
  if (t === 'fire' || t === 'ember') return { ...makeCell('smoke'), temp: 20 };
  if (t === 'steam') return { ...makeCell('water'), temp: 20 };
  if (t === 'water') return { ...makeCell('ice'), temp: -10 };
  if (t === 'saltWater') return { ...makeCell('ice'), temp: -10 };
  if (t === 'plasma') return { ...makeCell('spark'), temp: 20 };
  if (t === 'smoke') return emptyCell();
  if (t === 'mud' || t === 'clay') return { ...makeCell('rock'), temp: 20 };
  if (t === 'oil') return { ...makeCell('wax'), temp: 20 };
  if (t === 'lampOil') return { ...makeCell('wax'), temp: 20 };
  if (t === 'honey') return { ...makeCell('wax'), temp: 20 };
  if (t === 'caramel') return { ...makeCell('wax'), temp: 20 };
  if (t === 'molasses') return { ...makeCell('wax'), temp: 20 };
  if (t === 'sap') return { ...makeCell('wax'), temp: 20 };
  if (t === 'glass') return { ...makeCell('crystal'), temp: 20 };
  if (t === 'toxic') return { ...makeCell('slime'), temp: 20 };
  if (t === 'methane' || t === 'propane') return { ...makeCell('oil'), temp: 20 };
  if (t === 'snow') return { ...makeCell('ice'), temp: -10 };
  if (t === 'grass' || t === 'plant') return { ...makeCell('snow'), temp: -10 };
  if (t === 'dirt' || t === 'mud') return { ...makeCell('permafrost'), temp: -10 };
  // New solid cool transforms
  if (t === 'gallium') return { ...makeCell('gallium'), temp: 20 }; // gallium solidifies when cooled
  if (t === 'stainedGlass') return { ...makeCell('crystal'), temp: 20 }; // stained glass → colored crystal
  if (t === 'sponge') return { ...makeCell('sponge'), temp: -10 }; // sponge freezes solid
  if (t === 'skin') return { ...makeCell('skin'), temp: -10 }; // skin gets frostbite color
  if (t === 'dryIce') return { ...makeCell('dryIce'), temp: -80 }; // dry ice gets colder
  // Blood freezes into solid dark ice
  if (t === 'blood') return { ...makeCell('ice'), temp: -10 };
  // Milk freezes into ice
  if (t === 'milk') return { ...makeCell('ice'), temp: -10 };
  // Soda freezes into ice
  if (t === 'soda') return { ...makeCell('ice'), temp: -10 };
  // Juice freezes into ice
  if (t === 'juice') return { ...makeCell('ice'), temp: -10 };
  // Alcohol resists freezing, becomes slush (slime)
  if (t === 'alcohol') return { ...makeCell('slime'), temp: -10 };
  // Vinegar freezes into ice
  if (t === 'vinegar') return { ...makeCell('ice'), temp: -10 };
  // Soap freezes into foam
  if (t === 'soap') return { ...makeCell('foam'), temp: -10 };
  // Bleach freezes into ice
  if (t === 'bleach') return { ...makeCell('ice'), temp: -10 };
  // Dye freezes into crystal
  if (t === 'dye') return { ...makeCell('crystal'), temp: -10 };
  // Ink freezes into obsidian-like solid
  if (t === 'ink') return { ...makeCell('obsidian'), temp: -10 };
  // Vaccine freezes into ice
  if (t === 'vaccine') return { ...makeCell('ice'), temp: -10 };
  // Antidote freezes into crystal
  if (t === 'antidote') return { ...makeCell('crystal'), temp: -10 };
  // Poison freezes into solid
  if (t === 'poison') return { ...makeCell('ice'), temp: -10 };
  // Ketchup freezes into solid
  if (t === 'ketchup') return { ...makeCell('ice'), temp: -10 };
  // Mayo freezes into solid
  if (t === 'mayo') return { ...makeCell('ice'), temp: -10 };
  // Glue hardens into solid
  if (t === 'glue') return { ...makeCell('glass'), temp: 20 };
  // Cement hardens into concrete
  if (t === 'cement') return { ...makeCell('concrete'), temp: 20 };
  // LiquidHydrogen freezes into ice
  if (t === 'liquidHydrogen') return { ...makeCell('ice'), temp: -100 };
  // LiquidNitrogen freezes everything nearby (handled in sim), becomes ice
  if (t === 'liquidNitrogen') return { ...makeCell('ice'), temp: -100 };
  // Mercury freezes into solid metal
  if (t === 'mercury') return { ...makeCell('metal'), temp: -10 };
  // Foam freezes into ice
  if (t === 'foam') return { ...makeCell('ice'), temp: -10 };
  if (isAnimal(t)) return { ...makeCell('bone'), temp: 20 };
  // New powder cool transforms
  if (t === 'dust') return { ...cell, temp: newTemp };
  if (t === 'charcoal') return { ...cell, temp: newTemp };
  if (t === 'sodium') return { ...cell, temp: newTemp };
  if (t === 'calcium') return { ...cell, temp: newTemp };
  if (t === 'potassium') return { ...cell, temp: newTemp };
  if (t === 'magnesium') return { ...cell, temp: newTemp };
  if (t === 'lye') return { ...cell, temp: newTemp };
  if (t === 'slag') return { ...makeCell('rock'), temp: 20 };
  if (t === 'uranium') return { ...cell, temp: newTemp };
  if (t === 'goldCoin') return { ...cell, temp: newTemp };
  if (t === 'rust') return { ...cell, temp: newTemp };
  if (t === 'metalScrap') return { ...cell, temp: newTemp };
  if (t === 'glassShard') return { ...cell, temp: newTemp };
  if (t === 'bakedClay') return { ...cell, temp: newTemp };
  if (t === 'feather') return { ...cell, temp: newTemp };
  if (t === 'confetti') return { ...cell, temp: newTemp };
  if (t === 'glitter') return { ...cell, temp: newTemp };
  if (t === 'bead') return { ...cell, temp: newTemp };
  if (t === 'colorSand') return { ...cell, temp: newTemp };
  if (t === 'borax') return { ...cell, temp: newTemp };
  // Special elements — resist cooling
  if (t === 'grayGoo') return { ...makeCell('grayGoo'), temp: newTemp };
  if (t === 'filler') return { ...makeCell('filler'), temp: newTemp };
  if (t === 'loopy') return { ...makeCell('loopy'), temp: newTemp };
  if (t === 'virus') return { ...makeCell('virus'), temp: newTemp };
  if (t === 'randomness') return { ...makeCell('randomness'), temp: newTemp };
  if (t === 'midasTouch') return { ...makeCell('midasTouch'), temp: newTemp };
  return { ...cell, temp: newTemp };
}

export default function SandBoxx({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<Cell[][]>([]);
  const rafRef = useRef<number>(0);
  const tickRef = useRef(0);
  const pausedRef = useRef(false);
  const mouseRef = useRef({ down: false, x: 0, y: 0 });
  const toolRef = useRef<ToolType>('draw');
  const selectedRef = useRef<ElementType>('sand');
  const brushRef = useRef(5);
  const tpsRef = useRef(0);
  const lastTpsTime = useRef(0);
  const frameCount = useRef(0);

  const [paused, setPaused] = useState(false);
  const [selectedElement, setSelectedElement] = useState<ElementType>('sand');
  const [activeTool, setActiveTool] = useState<ToolType>('draw');
  const [activeCategory, setActiveCategory] = useState('Land');
  const [brushSize, setBrushSize] = useState(5);
  const [tps, setTps] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const grid: Cell[][] = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        grid[r][c] = emptyCell();
      }
    }
    gridRef.current = grid;
  }, []);

  useEffect(() => { selectedRef.current = selectedElement; }, [selectedElement]);
  useEffect(() => { toolRef.current = activeTool; }, [activeTool]);
  useEffect(() => { brushRef.current = brushSize; }, [brushSize]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const paintAt = useCallback((gx: number, gy: number) => {
    const grid = gridRef.current;
    let r = brushRef.current;
    const tool = toolRef.current;
    const sel = selectedRef.current;
    const half = Math.floor(r / 2);
    for (let dy = 0; dy < r; dy++) {
      for (let dx = 0; dx < r; dx++) {
        const row = gy - half + dy;
        const col = gx - half + dx;
        if (row < 0 || row >= ROWS || col < 0 || col >= COLS) continue;
        if (tool === 'erase') {
          grid[row][col] = emptyCell();
        } else if (tool === 'heat') {
          const cell = grid[row][col];
          if (cell.type === 'empty') continue;
          const newTemp = Math.min(cell.temp + 12, 2000);
          if (newTemp >= 200) {
            const result = applyHeat(cell, grid, row, col);
            if (result) { grid[row][col] = result; continue; }
          }
          grid[row][col] = { ...cell, temp: newTemp };
        } else if (tool === 'cool') {
          const cell = grid[row][col];
          if (cell.type === 'empty') continue;
          const newTemp = Math.max(cell.temp - 12, -100);
          if (newTemp <= -20) {
            const result = applyCool(cell);
            if (result) { grid[row][col] = result; continue; }
          }
          grid[row][col] = { ...cell, temp: newTemp };
        } else if (tool === 'draw') {
          if (isEmpty(grid[row][col].type) || Math.random() < 0.3) {
            grid[row][col] = makeCell(sel);
          }
        }
      }
    }
  }, []);

  const getGridPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { gx: 0, gy: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = COLS / rect.width;
    const scaleY = ROWS / rect.height;
    return {
      gx: Math.floor((e.clientX - rect.left) * scaleX),
      gy: Math.floor((e.clientY - rect.top) * scaleY),
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    mouseRef.current.down = true;
    const { gx, gy } = getGridPos(e);
    mouseRef.current.x = gx;
    mouseRef.current.y = gy;
    paintAt(gx, gy);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { gx, gy } = getGridPos(e);
    setMousePos({ x: gx, y: gy });
    if (!mouseRef.current.down) return;
    let px = mouseRef.current.x;
    let py = mouseRef.current.y;
    let dx = gx - px;
    let dy = gy - py;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) {
      const ix = Math.round(px + (dx * i) / steps);
      const iy = Math.round(py + (dy * i) / steps);
      paintAt(ix, iy);
    }
    mouseRef.current.x = gx;
    mouseRef.current.y = gy;
  };

  const handleMouseUp = () => { mouseRef.current.down = false; };

  const simulate = useCallback(() => {
    const grid = gridRef.current;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        grid[r][c].updated = false;

    for (let r = ROWS - 1; r >= 0; r--) {
      const leftToRight = tickRef.current % 2 === 0;
      for (let ci = 0; ci < COLS; ci++) {
        let c = leftToRight ? ci : COLS - 1 - ci;
        const cell = grid[r][c];
        if (cell.updated || cell.type === 'empty') continue;
        const t = cell.type;

        // ── Powder physics ────────────────────────────────────────────────────
        if (isPowder(t)) {
          let moved = false;
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
            moved = true;
          } else if (r + 1 < ROWS && isGas(grid[r + 1][c].type)) {
            // Fall through gas
            const tmp = grid[r + 1][c];
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = { ...tmp, updated: true };
            moved = true;
          } else if (r + 1 < ROWS && isLiquid(grid[r + 1][c].type)) {
            const tmp = grid[r + 1][c];
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = { ...tmp, updated: true };
            moved = true;
          } else {
            const dir = Math.random() < 0.5 ? 1 : -1;
            const nc1 = c + dir;
            const nc2 = c - dir;
            if (r + 1 < ROWS && nc1 >= 0 && nc1 < COLS && (isEmpty(grid[r + 1][nc1].type) || isGas(grid[r + 1][nc1].type))) {
              const tmp = grid[r + 1][nc1];
              grid[r + 1][nc1] = { ...cell, updated: true };
              grid[r][c] = isGas(tmp.type) ? { ...tmp, updated: true } : emptyCell();
              moved = true;
            } else if (r + 1 < ROWS && nc2 >= 0 && nc2 < COLS && (isEmpty(grid[r + 1][nc2].type) || isGas(grid[r + 1][nc2].type))) {
              const tmp = grid[r + 1][nc2];
              grid[r + 1][nc2] = { ...cell, updated: true };
              grid[r][c] = isGas(tmp.type) ? { ...tmp, updated: true } : emptyCell();
              moved = true;
            }
          }
          if (!moved) grid[r][c].updated = true;

          if (t === 'snow' && cell.temp > 5) { grid[r][c] = makeCell('water'); grid[r][c].updated = true; }
          if (t === 'permafrost' && cell.temp > 30) { grid[r][c] = makeCell('water'); grid[r][c].updated = true; }
          if (t === 'sulfur' && cell.temp > 250) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
          if (t === 'salt') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.01) {
                grid[r][c] = emptyCell();
                break;
              }
            }
          }
          if ((t === 'grass' || t === 'flower' || t === 'moss' || t === 'algae' || t === 'petal' || t === 'lichen') && cell.temp > 80) {
            grid[r][c] = makeCell('fire'); grid[r][c].updated = true;
          }
          // Seeds sprout on dirt/mud
          if (t === 'seeds' && r + 1 < ROWS && (grid[r + 1][c].type === 'dirt' || grid[r + 1][c].type === 'mud' || grid[r + 1][c].type === 'mulch') && Math.random() < 0.003) {
            grid[r][c] = makeCell('sapling'); grid[r][c].updated = true;
          }
          // FlowerSeed sprouts into petal
          if (t === 'flowerSeed' && r + 1 < ROWS && (grid[r + 1][c].type === 'dirt' || grid[r + 1][c].type === 'grass') && Math.random() < 0.003) {
            grid[r][c] = makeCell('petal'); grid[r][c].updated = true;
          }
          // Pollen drifts and fertilizes flowers
          if (t === 'pollen' && Math.random() < 0.01) {
            const nc = c + (Math.random() < 0.5 ? 1 : -1);
            if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
              grid[r][nc] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // MushroomSpore grows on mulch/mycelium
          if (t === 'mushroomSpore' && r + 1 < ROWS && (grid[r + 1][c].type === 'mulch' || grid[r + 1][c].type === 'mycelium' || grid[r + 1][c].type === 'dirt') && Math.random() < 0.002) {
            grid[r][c] = makeCell('mycelium'); grid[r][c].updated = true;
          }
          // Pinecone sprouts into sapling
          if (t === 'pinecone' && r + 1 < ROWS && (grid[r + 1][c].type === 'dirt' || grid[r + 1][c].type === 'mulch') && Math.random() < 0.001) {
            grid[r][c] = makeCell('sapling'); grid[r][c].updated = true;
          }
          // Lichen spreads on rock
          if (t === 'lichen' && Math.random() < 0.0005) {
            const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'rock' || grid[nr][nc2].type === 'rockwall' || grid[nr][nc2].type === 'marble')) {
              grid[nr][nc2] = makeCell('lichen');
            }
          }

          // ── New Powder behaviors ──────────────────────────────────────────
          // Dust: drifts in air, clogs vents — slowly rises upward when disturbed
          if (t === 'dust' && Math.random() < 0.003) {
            if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              grid[r - 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // Charcoal: burns slowly, produces smoke; absorbs moisture
          if (t === 'charcoal') {
            if (cell.temp > 200) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.01) {
                grid[nr][nc2] = emptyCell(); // absorbs water
              }
            }
          }
          // Tinder: ignites at very low temp, spreads fire fast
          if (t === 'tinder' && cell.temp > 40) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
          // Sawdust: ignites easily, produces thick smoke
          if (t === 'sawdust') {
            if (cell.temp > 80) {
              grid[r][c] = makeCell('smoke'); grid[r][c].updated = true;
              if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('fire');
            }
          }
          // Incense: slowly burns and releases purple smoke
          if (t === 'incense' && Math.random() < 0.002) {
            if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              const smokeCell = makeCell('smoke');
              smokeCell.color = packRGBA(randInt(100,160), randInt(40,80), randInt(160,220), 180);
              grid[r - 1][c] = smokeCell;
            }
            if (cell.temp > 150) { grid[r][c] = emptyCell(); }
          }
          // Sodium: explodes violently in water
          if (t === 'sodium') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'water' || grid[nr][nc2].type === 'saltWater') && Math.random() < 0.3) {
                const er = 4;
                for (let edr = -er; edr <= er; edr++) {
                  for (let edc = -er; edc <= er; edc++) {
                    if (edr*edr+edc*edc > er*er) continue;
                    const enr = r+edr; const enc = c+edc;
                    if (enr >= 0 && enr < ROWS && enc >= 0 && enc < COLS && Math.random() < 0.5) {
                      grid[enr][enc] = makeCell('fire');
                    }
                  }
                }
                grid[r][c] = emptyCell();
              }
            }
          }
          // Calcium: reacts with water to produce heat and foam
          if (t === 'calcium') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.05) {
                grid[nr][nc2] = makeCell('foam');
                grid[r][c].temp = Math.min(cell.temp + 50, 2000);
                if (Math.random() < 0.1) grid[r][c] = emptyCell();
              }
            }
          }
          // Potassium: ignites in water, burns with purple flame
          if (t === 'potassium') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'water' || grid[nr][nc2].type === 'saltWater') && Math.random() < 0.2) {
                const fireCell = makeCell('fire');
                fireCell.color = packRGBA(randInt(140,180), randInt(20,60), randInt(200,255));
                grid[r][c] = fireCell;
              }
            }
          }
          // Magnesium: burns extremely bright white when ignited
          if (t === 'magnesium' && cell.temp > 400) {
            const brightFire = makeCell('fire');
            brightFire.color = packRGBA(255, 255, 240);
            grid[r][c] = brightFire;
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 30, 2000);
              }
            }
          }
          // Lye: dissolves organic matter, reacts with fat/oil to make soap
          if (t === 'lye') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'oil' || nt === 'lampOil') && Math.random() < 0.05) {
                  grid[nr][nc2] = makeCell('soap');
                  if (Math.random() < 0.3) grid[r][c] = emptyCell();
                }
                if ((nt === 'skin' || nt === 'bone') && Math.random() < 0.02) {
                  grid[nr][nc2] = emptyCell();
                }
                if (isAnimal(nt) && Math.random() < 0.01) {
                  grid[nr][nc2] = makeCell('bone');
                }
              }
            }
          }
          // Slag: slowly cools from lava, releases heat
          if (t === 'slag') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 3, 2000);
              }
            }
            if (cell.temp > 800) { grid[r][c] = makeCell('lava'); grid[r][c].updated = true; }
          }
          // Uranium: radioactive — slowly damages nearby cells and glows green
          if (t === 'uranium' && Math.random() < 0.005) {
            grid[r][c].color = packRGBA(randInt(40,100), randInt(200,255), randInt(30,80));
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (isAnimal(nt) && Math.random() < 0.005) { grid[nr][nc2] = makeCell('bone'); }
                if ((nt === 'plant' || nt === 'grass') && Math.random() < 0.002) { grid[nr][nc2] = makeCell('plague'); }
                grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 1, 2000);
              }
            }
          }
          // GoldCoin: inert, shiny — bounces off other coins (repels)
          if (t === 'goldCoin') {
            grid[r][c].color = packRGBA(randInt(210,245), randInt(175,210), randInt(10,40));
            if (cell.temp > 1000) { grid[r][c] = makeCell('lava'); grid[r][c].updated = true; }
          }
          // Rust: spreads to nearby iron/metal, weakens structures
          if (t === 'rust' && Math.random() < 0.002) {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'iron' || nt === 'metal' || nt === 'steel') && Math.random() < 0.01) {
                  grid[nr][nc2] = makeCell('rust');
                }
              }
            }
            // Rust crumbles over time
            if (Math.random() < 0.0003) { grid[r][c] = makeCell('dust'); grid[r][c].updated = true; }
          }
          // MetalScrap: sharp — cuts through soft materials, conducts heat
          if (t === 'metalScrap') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'cloth' || nt === 'paper' || nt === 'skin') && Math.random() < 0.01) {
                  grid[nr][nc2] = makeCell('blood');
                }
              }
            }
            grid[r][c].temp = Math.min(cell.temp + 1, 2000);
          }
          // GlassShard: cuts animals, refracts light (sparkles near fire)
          if (t === 'glassShard') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (isAnimal(nt) && Math.random() < 0.02) { grid[nr][nc2] = makeCell('blood'); }
                if (nt === 'fire' && Math.random() < 0.05) {
                  grid[r][c].color = packRGBA(randInt(150,255), randInt(150,255), randInt(150,255), 200);
                  if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('spark');
                }
              }
            }
            if (cell.temp > 1200) { grid[r][c] = makeCell('lava'); grid[r][c].updated = true; }
          }
          // BakedClay: very hard — resists acid, shatters into dust under extreme heat
          if (t === 'bakedClay') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.001) {
                grid[nr][nc2] = emptyCell(); // resists acid
              }
            }
            if (cell.temp > 1400) { grid[r][c] = makeCell('dust'); grid[r][c].updated = true; }
          }
          // Feather: floats upward slowly, very light
          if (t === 'feather' && Math.random() < 0.05) {
            if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              grid[r - 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else {
              const nc2 = c + (Math.random() < 0.5 ? 1 : -1);
              if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
                grid[r][nc2] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
              }
            }
            if (cell.temp > 80) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
          }
          // Confetti: colorful, drifts and changes color every tick
          if (t === 'confetti') {
            grid[r][c].color = packRGBA(randInt(100,255), randInt(100,255), randInt(100,255));
            if (Math.random() < 0.02) {
              const nc2 = c + (Math.random() < 0.5 ? 1 : -1);
              if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
                grid[r][nc2] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
              }
            }
          }
          // Glitter: sparkles near fire/light, reflects colors
          if (t === 'glitter') {
            if (Math.random() < 0.1) {
              grid[r][c].color = packRGBA(randInt(180,255), randInt(180,255), randInt(180,255));
            }
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'fire' || grid[nr][nc2].type === 'spark') && Math.random() < 0.1) {
                if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('spark');
              }
            }
          }
          // Bead: bounces — rolls fast on flat surfaces
          if (t === 'bead' && Math.random() < 0.15) {
            const dir = Math.random() < 0.5 ? 1 : -1;
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type) && r + 1 < ROWS && !isEmpty(grid[r + 1][nc2].type)) {
              grid[r][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // ColorSand: like sand but leaves a colorful trail, dyes nearby water
          if (t === 'colorSand') {
            grid[r][c].color = packRGBA(randInt(150,255), randInt(80,200), randInt(80,200));
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.02) {
                grid[nr][nc2] = makeCell('dye');
              }
            }
          }
          // Borax: fire retardant — extinguishes fire nearby, dissolves in water
          if (t === 'borax') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'fire' || nt === 'ember') && Math.random() < 0.2) {
                  grid[nr][nc2] = emptyCell();
                }
                if (nt === 'water' && Math.random() < 0.05) {
                  grid[r][c] = emptyCell(); // dissolves in water
                }
              }
            }
          }

          // ── Special element behaviors ─────────────────────────────────────

          // Gray Goo: spreads to adjacent cells, converts everything, makes cells fall off map
          if (t === 'grayGoo') {
            grid[r][c].color = packRGBA(randInt(100,150), randInt(100,150), randInt(100,150), 230);
            // Spread to neighbors, converting them
            if (Math.random() < 0.15) {
              const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
              const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && !isEmpty(grid[nr][nc2].type) && grid[nr][nc2].type !== 'grayGoo') {
                grid[nr][nc2] = makeCell('grayGoo');
              }
            }
            // Slowly fall off the bottom of the map
            if (r === ROWS - 1 && Math.random() < 0.05) {
              grid[r][c] = emptyCell();
            }
            // Drag nearby goo downward faster
            if (r + 1 < ROWS && grid[r + 1][c].type === 'grayGoo' && Math.random() < 0.1) {
              grid[r][c] = emptyCell();
            }
          }

          // Filler: spread 1 pixel per tick into a single random adjacent empty cell
          if (t === 'filler') {
            grid[r][c].color = packRGBA(128, 0, 200, 220);
            const dirs4 = [[-1,0],[1,0],[0,-1],[0,1]];
            // Shuffle dirs4 and pick the first empty neighbor only
            const shuffled4 = dirs4.sort(() => Math.random() - 0.5);
            for (const [dr, dc] of shuffled4) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
                grid[nr][nc2] = makeCell('filler');
                break; // only 1 pixel per tick
              }
            }
          }

          // Loopy: causes any element it touches to jump upward and duplicate itself (stays its original type)
          if (t === 'loopy') {
            grid[r][c].color = packRGBA(randInt(220,255), randInt(80,160), randInt(180,240), 220);
            // Touch neighbors — mark them with life=90 (1.5 seconds) so they keep jumping
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (nt !== 'empty' && nt !== 'loopy' && grid[nr][nc2].life <= 0) {
                  grid[nr][nc2].life = 90;
                }
              }
            }
            // Loopy stays in place — it does not move itself
          }

          // Loopy-charged cells: keep jumping/spreading for their remaining life ticks
          if (t !== 'empty' && t !== 'loopy' && t !== 'fire' && t !== 'smoke' && t !== 'steam' && t !== 'ember' && t !== 'bubble' && t !== 'colorSmoke' && t !== 'sprayPaint' && !(['coldFire','light','laser','radiation','neutron','proton','electric','lightning','bless','godRay','heatRay','freezeRay','explosion','cook','incinerate','roomTemp'] as ElementType[]).includes(t) && cell.life > 0) {
            cell.life--;
            if (Math.random() < 0.5) {
              // Try to jump upward
              let jumped = false;
              for (let jump = 1; jump <= 4; jump++) {
                const jumpDest = r - jump;
                if (jumpDest >= 0 && isEmpty(grid[jumpDest][c].type)) {
                  grid[jumpDest][c] = { ...cell, updated: true };
                  // Leave a fresh duplicate at original position
                  grid[r][c] = { ...makeCell(t), life: cell.life, updated: false };
                  jumped = true;
                  break;
                }
              }
              // If can't jump up, spread sideways
              if (!jumped) {
                for (const [ddr, ddc] of [[0,-1],[0,1],[-1,0]]) {
                  const sr = r + ddr; const sc = c + ddc;
                  if (sr >= 0 && sr < ROWS && sc >= 0 && sc < COLS && isEmpty(grid[sr][sc].type)) {
                    grid[sr][sc] = { ...makeCell(t), life: Math.floor(cell.life / 2), updated: true };
                    break;
                  }
                }
              }
            }
          }

          // Virus: rapidly converts everything it touches into more virus
          if (t === 'virus') {
            grid[r][c].color = packRGBA(randInt(140,200), randInt(0,40), randInt(140,200), 230);
            if (Math.random() < 0.35) {
              const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
              const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && !isEmpty(grid[nr][nc2].type) && grid[nr][nc2].type !== 'virus') {
                grid[nr][nc2] = makeCell('virus');
              }
            }
          }

          // Randomness: does random actions every tick forever
          if (t === 'randomness') {
            grid[r][c].color = packRGBA(randInt(20,80), randInt(160,220), randInt(160,220), 210);
            const action = Math.floor(Math.random() * 2);
            if (action === 0) {
              // Teleport to random empty location
              const tr = randInt(0, ROWS - 1); const tc = randInt(0, COLS - 1);
              if (isEmpty(grid[tr][tc].type)) {
                grid[tr][tc] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
              }
            } else if (action === 1) {
              // Flicker color only — no effect on other cells
              grid[r][c].color = packRGBA(randInt(20,80), randInt(160,220), randInt(160,220), 210);
            }
            // Always flicker color
            if (grid[r][c].type === 'randomness') {
              grid[r][c].color = packRGBA(randInt(20,80), randInt(160,220), randInt(160,220), 210);
            }
          }

          // Midas Touch: turns everything it touches into gold
          if (t === 'midasTouch') {
            grid[r][c].color = packRGBA(randInt(220,255), randInt(180,230), randInt(0,40), 240);
            if (Math.random() < 0.2) {
              const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
              const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && !isEmpty(grid[nr][nc2].type) && grid[nr][nc2].type !== 'midasTouch' && grid[nr][nc2].type !== 'gold') {
                grid[nr][nc2] = makeCell('gold');
              }
            }
          }
        }

        // ── Liquid physics ────────────────────────────────────────────────
        else if (isLiquid(t)) {
          let moved = false;
          // Molasses moves very slowly — only falls/spreads rarely
          const molassesChance = t === 'molasses' ? 0.08 : 1;
          if (Math.random() > molassesChance) { grid[r][c].updated = true; continue; }

          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
            moved = true;
          } else if (r + 1 < ROWS && isGas(grid[r + 1][c].type)) {
            // Liquid falls through gas
            const tmp = grid[r + 1][c];
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = { ...tmp, updated: true };
            moved = true;
          } else {
            const dir = Math.random() < 0.5 ? 1 : -1;
            // Spread rates: molasses=0, glue=1, cement=1, honey/caramel/sap/ketchup/mayo=1, lava=2, others=3-4
            const spread = t === 'molasses' ? 0
              : t === 'glue' || t === 'cement' ? 1
              : t === 'honey' || t === 'caramel' || t === 'sap' || t === 'ketchup' || t === 'mayo' ? 1
              : t === 'lava' ? 2
              : t === 'water' || t === 'milk' || t === 'blood' || t === 'poison' || t === 'primordialSoup' || t === 'saltWater' || t === 'soda' || t === 'juice' || t === 'vinegar' || t === 'alcohol' || t === 'bleach' || t === 'vaccine' || t === 'antidote' || t === 'liquidHydrogen' || t === 'liquidNitrogen' ? 4
              : 3;
            for (let s = 1; s <= spread && !moved; s++) {
              const nc = c + dir * s;
              if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
                grid[r][nc] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
                moved = true;
              } else if (nc >= 0 && nc < COLS && !isEmpty(grid[r][nc].type)) {
                break;
              }
            }
            if (!moved) {
              const nc = c - dir;
              if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
                grid[r][nc] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
                moved = true;
              }
            }
          }
          if (!moved) grid[r][c].updated = true;

          // ── Per-liquid behaviors ──────────────────────────────────────────
          if (t === 'water') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                if (grid[nr][nc].type === 'lava') {
                  grid[r][c] = makeCell('steam');
                  grid[nr][nc] = makeCell('rock');
                  break;
                }
              }
            }
            if (cell.temp < -5) { grid[r][c] = makeCell('ice'); grid[r][c].updated = true; }
          }

          if (t === 'saltWater') {
            // Salt water corrodes metals slowly
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                if ((grid[nr][nc].type === 'metal' || grid[nr][nc].type === 'copper') && Math.random() < 0.002) {
                  grid[nr][nc].color = packRGBA(randInt(120,160), randInt(60,90), randInt(20,50));
                }
                if (grid[nr][nc].type === 'lava') {
                  grid[r][c] = makeCell('steam');
                  grid[nr][nc] = makeCell('rock');
                  break;
                }
              }
            }
            if (cell.temp < -10) { grid[r][c] = makeCell('ice'); grid[r][c].updated = true; }
          }

          if (t === 'lava') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                grid[nr][nc].temp = Math.min(grid[nr][nc].temp + 10, 2000);
                if (isFlammable(grid[nr][nc].type) && Math.random() < 0.05) {
                  grid[nr][nc] = makeCell('fire');
                }
              }
            }
            const lavaTimer = (cell.lavaTimer ?? 0) + 1;
            grid[r][c].lavaTimer = lavaTimer;
            if (cell.temp < 300 && lavaTimer > 300 && Math.random() < 0.005) {
              grid[r][c] = makeCell('rock');
              grid[r][c].updated = true;
            } else if (cell.temp < 600 && lavaTimer > 150 && Math.random() < 0.002) {
              grid[r][c].color = packRGBA(randInt(100,160), randInt(30,60), randInt(0,20));
            }
          }

          if (t === 'acid') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if (!isEmpty(nt) && !isGas(nt) && nt !== 'acid' && nt !== 'glass' && nt !== 'metal' && nt !== 'titanium' && nt !== 'diamond' && Math.random() < 0.02) {
                  grid[nr][nc] = emptyCell();
                  if (Math.random() < 0.3) grid[r][c] = emptyCell();
                }
              }
            }
          }

          if (t === 'oil' && cell.temp > 200) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }

          if (t === 'lampOil') {
            // LampOil ignites easily and burns brighter
            if (cell.temp > 100) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'fire' && Math.random() < 0.1) {
                grid[r][c] = makeCell('fire'); grid[r][c].updated = true;
              }
            }
          }

          if (t === 'foam') {
            // Foam slowly evaporates
            if (Math.random() < 0.002) { grid[r][c] = emptyCell(); }
            // Foam extinguishes fire
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'fire' && Math.random() < 0.2) {
                grid[nr][nc] = makeCell('steam');
              }
            }
          }

          // Blood: makes humans sick on contact, becomes steam+DNA when heated
          if (t === 'blood') {
            if (cell.temp > 150) {
              grid[r][c] = makeCell('steam'); grid[r][c].updated = true;
              // Drop colorful DNA (represented as dye particles)
              if (Math.random() < 0.5 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
                grid[r + 1][c] = makeCell('dye');
              }
            }
            // Blood makes humans sick (converts to plague)
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'human' && Math.random() < 0.05) {
                grid[nr][nc] = makeCell('plague');
              }
            }
          }

          if (t === 'poison') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'water' && Math.random() < 0.005) {
                grid[nr][nc] = makeCell('poison');
              }
            }
            // Poison kills animals on contact
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && isAnimal(grid[nr][nc].type) && Math.random() < 0.02) {
                grid[nr][nc] = makeCell('bone');
              }
            }
          }

          if (t === 'slime' && Math.random() < 0.0005) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && isEmpty(grid[nr][nc].type)) {
              grid[nr][nc] = makeCell('slime');
            }
          }

          if (t === 'milk') {
            // Milk curdles near acid
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && (grid[nr][nc].type === 'acid' || grid[nr][nc].type === 'vinegar') && Math.random() < 0.05) {
                grid[r][c] = makeCell('ash'); grid[r][c].updated = true;
              }
            }
          }

          if (t === 'soda') {
            // Soda fizzes: releases CO2 bubbles upward
            if (Math.random() < 0.01 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              grid[r - 1][c] = makeCell('co2');
            }
            // Soda reacts with mentos (salt) to explode
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'salt' && Math.random() < 0.1) {
                grid[r][c] = makeCell('foam'); grid[r][c].updated = true;
              }
            }
          }

          if (t === 'juice') {
            // Juice ferments near warmth into alcohol
            if (cell.temp > 30 && Math.random() < 0.0005) {
              grid[r][c] = makeCell('alcohol'); grid[r][c].updated = true;
            }
          }

          if (t === 'vinegar') {
            // Vinegar dissolves limestone/chalk/marble
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'limestone' || nt === 'chalk' || nt === 'marble') && Math.random() < 0.01) {
                  grid[nr][nc] = emptyCell();
                  if (Math.random() < 0.3) grid[r][c] = makeCell('co2');
                }
              }
            }
          }

          if (t === 'alcohol') {
            if (cell.temp > 80) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
            // Alcohol disinfects: kills plague/poison nearby
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'plague' || nt === 'poison') && Math.random() < 0.05) {
                  grid[nr][nc] = emptyCell();
                }
              }
            }
          }

          if (t === 'soap') {
            // Soap creates foam when touching water
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'water' && Math.random() < 0.02) {
                grid[nr][nc] = makeCell('foam');
              }
            }
          }

          if (t === 'bleach') {
            // Bleach destroys organic matter
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'plant' || nt === 'grass' || nt === 'algae' || nt === 'plague' || nt === 'slime') && Math.random() < 0.05) {
                  grid[nr][nc] = emptyCell();
                }
                if (isAnimal(nt) && Math.random() < 0.01) {
                  grid[nr][nc] = makeCell('bone');
                }
              }
            }
          }

          if (t === 'dye') {
            // Dye colors nearby water
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'water' && Math.random() < 0.02) {
                grid[nr][nc] = makeCell('dye');
              }
            }
          }

          if (t === 'ink') {
            // Ink stains sand/dirt permanently (color change)
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'sand' || nt === 'dirt') && Math.random() < 0.01) {
                  grid[nr][nc].color = packRGBA(randInt(10,40), randInt(10,40), randInt(30,70));
                }
              }
            }
          }

          if (t === 'vaccine') {
            // Vaccine cures plague on contact
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if (nt === 'plague' && Math.random() < 0.1) {
                  grid[nr][nc] = makeCell('water');
                }
                if (nt === 'human' && grid[nr][nc].life < 0) {
                  grid[nr][nc].life = 100;
                }
              }
            }
          }

          if (t === 'antidote') {
            // Antidote neutralizes poison on contact
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'poison' || nt === 'toxic') && Math.random() < 0.15) {
                  grid[nr][nc] = makeCell('water');
                }
              }
            }
          }

          if (t === 'honey') {
            // Honey traps small animals
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nt = grid[nr][nc].type;
                if ((nt === 'ant' || nt === 'flea' || nt === 'fly') && Math.random() < 0.05) {
                  grid[nr][nc] = makeCell('honey');
                }
              }
            }
          }

          if (t === 'sap') {
            // Sap hardens into wax over time
            if (Math.random() < 0.0002) { grid[r][c] = makeCell('wax'); grid[r][c].updated = true; }
          }

          if (t === 'caramel') {
            // Caramel hardens when cool
            if (cell.temp < 10 && Math.random() < 0.01) { grid[r][c] = makeCell('wax'); grid[r][c].updated = true; }
          }

          if (t === 'molasses') {
            // Molasses is very thick — already handled by slow movement above
            // Molasses hardens when cool
            if (cell.temp < 5 && Math.random() < 0.005) { grid[r][c] = makeCell('wax'); grid[r][c].updated = true; }
          }

          if (t === 'ketchup') {
            // Ketchup attracts rats
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].type === 'rat' && Math.random() < 0.05) {
                grid[r][c] = emptyCell();
              }
            }
          }

          if (t === 'glue') {
            // Glue hardens over time
            if (Math.random() < 0.0003) { grid[r][c] = makeCell('glass'); grid[r][c].updated = true; }
            // Glue traps animals
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && isAnimal(grid[nr][nc].type) && Math.random() < 0.03) {
                grid[nr][nc].dir = 0;
              }
            }
          }

          if (t === 'cement') {
            // Cement hardens over time into concrete
            if (Math.random() < 0.0005) { grid[r][c] = makeCell('concrete'); grid[r][c].updated = true; }
          }

          if (t === 'liquidHydrogen') {
            // Liquid hydrogen is super cold — freezes everything nearby
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                grid[nr][nc].temp = Math.max(grid[nr][nc].temp - 30, -200);
                if (isLiquid(grid[nr][nc].type) && grid[nr][nc].type !== 'liquidHydrogen' && Math.random() < 0.05) {
                  grid[nr][nc] = makeCell('ice');
                }
              }
            }
            // Evaporates into hydrogen gas
            if (cell.temp > -200 && Math.random() < 0.005) { grid[r][c] = makeCell('hydrogen'); grid[r][c].updated = true; }
          }

          if (t === 'liquidNitrogen') {
            // Liquid nitrogen is super cold — instantly freezes nearby liquids and kills animals
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                grid[nr][nc].temp = Math.max(grid[nr][nc].temp - 50, -200);
                if (isLiquid(grid[nr][nc].type) && grid[nr][nc].type !== 'liquidNitrogen' && Math.random() < 0.1) {
                  grid[nr][nc] = makeCell('ice');
                }
                if (isAnimal(grid[nr][nc].type) && Math.random() < 0.05) {
                  grid[nr][nc] = makeCell('bone');
                }
                if (grid[nr][nc].type === 'fire' && Math.random() < 0.5) {
                  grid[nr][nc] = emptyCell();
                }
              }
            }
            // Evaporates into nitrogen gas
            if (cell.temp > -180 && Math.random() < 0.005) { grid[r][c] = makeCell('nitrogen'); grid[r][c].updated = true; }
          }

          if (t === 'mercury') {
            // Mercury is toxic to animals
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc = c + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && isAnimal(grid[nr][nc].type) && Math.random() < 0.005) {
                grid[nr][nc] = makeCell('bone');
              }
            }
          }

          // PrimordialSoup: randomly spawns cells
          if (t === 'primordialSoup' && Math.random() < 0.001) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && isEmpty(grid[nr][nc].type)) {
              grid[nr][nc] = makeCell('cell');
            }
          }
        }

        // ── Gas physics ───────────────────────────────────────────────────────
        else if (isGas(t)) {
          // Clouds and heavy gases fall or hover; light gases rise
          const heavyGas = ['smog','dioxin','acidGas','stench','co2','chlorine','ammonia','sprayPaint','colorSmoke'].includes(t);
          const cloudType = ['cloud','rainCloud','snowCloud','hailCloud','thunderCloud','acidCloud','fireCloud'].includes(t);
          const energyGas = ['coldFire','light','laser','radiation','neutron','proton','electric','lightning','bless','godRay','heatRay','freezeRay','explosion','cook','incinerate','roomTemp'].includes(t);
          const neutralGas = ['bubble','fragrance','ozone','neon','argon'].includes(t) || energyGas;

          if (cloudType) {
            // Clouds drift sideways, stay at mid-height
            const dir = Math.random() < 0.5 ? 1 : -1;
            const nc = c + dir;
            if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
              grid[r][nc] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c].updated = true;
            }
          } else if (heavyGas) {
            // Heavy gases sink downward
            if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else {
              const dir = Math.random() < 0.5 ? 1 : -1;
              const nc = c + dir;
              if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
                grid[r][nc] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
              } else {
                grid[r][c].updated = true;
              }
            }
          } else if (neutralGas) {
            // Neutral gases drift randomly
            const dirs: [number,number][] = [[-1,0],[1,0],[0,1],[0,-1]];
            const [dr2, dc2] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr2 = r + dr2; const nc2 = c + dc2;
            if (nr2 >= 0 && nr2 < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr2][nc2].type)) {
              grid[nr2][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c].updated = true;
            }
          } else {
            // Light gases rise
            if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              grid[r - 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else {
              const dir = Math.random() < 0.5 ? 1 : -1;
              const nc = c + dir;
              if (nc >= 0 && nc < COLS && isEmpty(grid[r][nc].type)) {
                grid[r][nc] = { ...cell, updated: true };
                grid[r][c] = emptyCell();
              } else {
                grid[r][c].updated = true;
              }
            }
          }

          if (t === 'fire') {
            cell.life--;
            if (cell.life <= 0) {
              grid[r][c] = Math.random() < 0.4 ? makeCell('smoke') : emptyCell();
            } else {
              grid[r][c].color = getBaseColor('fire');
              for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                const nr = r + dr; const nc2 = c + dc;
                if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                  grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 5, 2000);
                  if (isFlammable(grid[nr][nc2].type) && Math.random() < 0.03) {
                    grid[nr][nc2] = makeCell('fire');
                  }
                  if (isAnimal(grid[nr][nc2].type) && Math.random() < 0.05) {
                    grid[nr][nc2] = makeCell('bone');
                  }
                }
              }
              if (Math.random() < 0.01 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
                grid[r + 1][c] = makeCell('ember');
              }
            }
          }
          if (t === 'ember') {
            cell.life--;
            if (cell.life <= 0) {
              grid[r][c] = Math.random() < 0.3 ? makeCell('ash') : emptyCell();
            } else {
              grid[r][c].color = getBaseColor('ember');
              for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                const nr = r + dr; const nc2 = c + dc;
                if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                  if (isFlammable(grid[nr][nc2].type) && Math.random() < 0.01) {
                    grid[nr][nc2] = makeCell('fire');
                  }
                }
              }
            }
          }
          if (t === 'smoke') {
            cell.life--;
            if (cell.life <= 0) grid[r][c] = emptyCell();
          }
          if (t === 'steam') {
            cell.life--;
            if (cell.life <= 0 || cell.temp < 80) {
              grid[r][c] = Math.random() < 0.3 ? makeCell('water') : emptyCell();
            }
          }
          if (t === 'spark') {
            if (Math.random() < 0.3) grid[r][c] = emptyCell();
          }
          if (t === 'hydrogen') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'oxygen' && Math.random() < 0.01) {
                grid[r][c] = makeCell('fire');
                grid[nr][nc2] = makeCell('steam');
              }
            }
          }
          if (t === 'methane' && cell.temp > 150) { grid[r][c] = makeCell('fire'); }
          if (t === 'propane' && cell.temp > 100) { grid[r][c] = makeCell('fire'); }
          if (t === 'chlorine') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'plant' || nt === 'grass' || nt === 'moss') && Math.random() < 0.02) {
                  grid[nr][nc2] = emptyCell();
                }
                if (nt === 'water' && Math.random() < 0.005) {
                  grid[nr][nc2] = makeCell('toxic');
                }
              }
            }
          }
          if (t === 'toxic') {
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((nt === 'plant' || nt === 'grass' || nt === 'moss' || nt === 'algae') && Math.random() < 0.01) {
                  grid[nr][nc2] = emptyCell();
                }
                if (isAnimal(nt) && Math.random() < 0.005) {
                  grid[nr][nc2] = makeCell('bone');
                }
              }
            }
            if (Math.random() < 0.002) grid[r][c] = emptyCell();
          }
          if (t === 'neon') {
            grid[r][c].color = packRGBA(randInt(230,255), randInt(50,100), randInt(50,100));
          }
          // ── New gas behaviors ─────────────────────────────────────────────
          if (t === 'bubble') {
            // Bubbles pop on contact with solids or after short life
            cell.life = cell.life || randInt(20,60);
            cell.life--;
            if (cell.life <= 0) { grid[r][c] = emptyCell(); }
            else { grid[r][c].color = packRGBA(randInt(180,220), randInt(220,255), randInt(240,255), randInt(60,100)); }
          }
          if (t === 'ammonia') {
            // Ammonia irritates animals, reacts with acid to neutralize
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                if (isAnimal(grid[nr][nc2].type) && Math.random() < 0.005) grid[nr][nc2] = makeCell('bone');
                if (grid[nr][nc2].type === 'acid' && Math.random() < 0.05) { grid[r][c] = emptyCell(); grid[nr][nc2] = makeCell('water'); }
              }
            }
            if (Math.random() < 0.001) grid[r][c] = emptyCell();
          }
          if (t === 'acidGas') {
            // Acid gas corrodes nearby solids and kills animals
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (isSolid(nt) && nt !== 'glass' && nt !== 'steel' && nt !== 'titanium' && Math.random() < 0.003) grid[nr][nc2] = emptyCell();
                if (isAnimal(nt) && Math.random() < 0.01) grid[nr][nc2] = makeCell('bone');
              }
            }
            if (Math.random() < 0.002) grid[r][c] = emptyCell();
          }
          if (t === 'dioxin') {
            // Dioxin is extremely toxic, persists long
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isAnimal(grid[nr][nc2].type) && Math.random() < 0.008) {
                grid[nr][nc2] = makeCell('bone');
              }
            }
            if (Math.random() < 0.0003) grid[r][c] = emptyCell();
          }
          if (t === 'smog') {
            // Smog reduces visibility (dark), slowly poisons animals
            grid[r][c].color = packRGBA(randInt(60,100), randInt(60,90), randInt(50,80), 190);
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isAnimal(grid[nr][nc2].type) && Math.random() < 0.002) {
                grid[nr][nc2] = makeCell('bone');
              }
            }
            if (Math.random() < 0.001) grid[r][c] = emptyCell();
          }
          if (t === 'stench') {
            // Stench repels animals (they move away)
            grid[r][c].color = packRGBA(randInt(90,130), randInt(110,150), randInt(10,50), 160);
            if (Math.random() < 0.002) grid[r][c] = emptyCell();
          }
          if (t === 'fragrance') {
            // Fragrance attracts bees, cycles pastel colors
            grid[r][c].color = packRGBA(randInt(200,255), randInt(140,200), randInt(200,255), randInt(100,150));
            if (Math.random() < 0.003) grid[r][c] = emptyCell();
          }
          if (t === 'ozone') {
            // Ozone blocks UV (protects plants), reacts with fire
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'fire' && Math.random() < 0.1) {
                grid[r][c] = emptyCell(); grid[nr][nc2] = emptyCell();
              }
            }
            if (Math.random() < 0.002) grid[r][c] = emptyCell();
          }
          if (t === 'cloud') {
            // Cloud drifts, occasionally rains water
            if (Math.random() < 0.005 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = makeCell('water');
            }
            grid[r][c].color = packRGBA(randInt(210,255), randInt(220,255), randInt(230,255), randInt(180,220));
          }
          if (t === 'rainCloud') {
            // Rain cloud rains frequently
            if (Math.random() < 0.05 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = makeCell('water');
            }
            grid[r][c].color = packRGBA(randInt(80,120), randInt(100,140), randInt(140,180), 220);
          }
          if (t === 'snowCloud') {
            // Snow cloud drops snow
            if (Math.random() < 0.03 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = makeCell('snow');
            }
            grid[r][c].color = packRGBA(randInt(190,230), randInt(205,240), randInt(225,255), 200);
          }
          if (t === 'hailCloud') {
            // Hail cloud drops gravel (hail)
            if (Math.random() < 0.02 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = makeCell('gravel');
            }
            grid[r][c].color = packRGBA(randInt(120,160), randInt(140,180), randInt(180,220), 210);
          }
          if (t === 'thunderCloud') {
            // Thunder cloud drops lightning downward and water
            if (Math.random() < 0.015 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = Math.random() < 0.4 ? makeCell('lightning') : makeCell('water');
            }
            grid[r][c].color = packRGBA(randInt(30,70), randInt(30,70), randInt(50,90), randInt(200,240));
          }
          if (t === 'acidCloud') {
            // Acid cloud rains acid
            if (Math.random() < 0.02 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = makeCell('acid');
            }
            grid[r][c].color = packRGBA(randInt(60,110), randInt(160,210), randInt(30,70), 200);
          }
          if (t === 'fireCloud') {
            // Fire cloud rains fire and embers
            if (Math.random() < 0.03 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = Math.random() < 0.5 ? makeCell('fire') : makeCell('ember');
            }
            grid[r][c].color = packRGBA(randInt(180,255), randInt(60,120), randInt(0,40), 200);
          }
          if (t === 'colorSmoke') {
            // Color smoke cycles through rainbow colors
            const tick = tickRef.current;
            const h = (tick * 0.02 + r * 0.1 + c * 0.07) % 1;
            const r2 = Math.round(Math.abs(Math.sin(h * 6.28)) * 200 + 55);
            const g2 = Math.round(Math.abs(Math.sin(h * 6.28 + 2.09)) * 200 + 55);
            const b2 = Math.round(Math.abs(Math.sin(h * 6.28 + 4.19)) * 200 + 55);
            grid[r][c].color = packRGBA(r2, g2, b2, 170);
            cell.life--;
            if (cell.life <= 0) grid[r][c] = emptyCell();
          }
          if (t === 'sprayPaint') {
            // Spray paint stains surfaces it touches with rainbow color
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if ((isSolid(nt) || isPowder(nt)) && Math.random() < 0.1) {
                  const tick = tickRef.current;
                  const h = (tick * 0.05 + nr * 0.1 + nc2 * 0.07) % 1;
                  grid[nr][nc2].color = packRGBA(
                    Math.round(Math.abs(Math.sin(h*6.28))*200+55),
                    Math.round(Math.abs(Math.sin(h*6.28+2.09))*200+55),
                    Math.round(Math.abs(Math.sin(h*6.28+4.19))*200+55)
                  );
                }
              }
            }
            cell.life--;
            if (cell.life <= 0) grid[r][c] = emptyCell();
          }
          // ── Energy type behaviors (gas-like, disappear very fast) ──────────
          const energyType = ['coldFire','light','laser','radiation','neutron','proton','electric','lightning','bless','godRay','heatRay','freezeRay','explosion','cook','incinerate','roomTemp'];
          if (energyType.includes(t)) {
            cell.life--;
            if (cell.life <= 0) { grid[r][c] = emptyCell(); }
            else {
              // Each energy has unique neighbor effects
              if (t === 'fire') { /* handled above */ }
              if (t === 'coldFire') {
                // Cold fire chills neighbors but doesn't burn
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    grid[nr][nc2].temp = Math.max(grid[nr][nc2].temp - 3, -100);
                    if (isAnimal(grid[nr][nc2].type) && Math.random()<0.02) grid[nr][nc2] = makeCell('bone');
                  }
                }
                grid[r][c].color = packRGBA(randInt(0,80), randInt(100,200), randInt(200,255), 200);
              }
              if (t === 'light') {
                // Light illuminates, heals animals slightly, destroys plague
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    if (grid[nr][nc2].type === 'plague' && Math.random()<0.1) grid[nr][nc2] = emptyCell();
                  }
                }
                grid[r][c].color = packRGBA(randInt(240,255), randInt(240,255), randInt(200,255), randInt(180,240));
              }
              if (t === 'laser') {
                // Laser burns through materials instantly
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if ((isSolid(nt)||isPowder(nt)) && Math.random()<0.05) grid[nr][nc2] = makeCell('fire');
                    if (isAnimal(nt) && Math.random()<0.1) grid[nr][nc2] = makeCell('bone');
                  }
                }
                grid[r][c].color = packRGBA(255, randInt(0,30), randInt(0,30), 230);
              }
              if (t === 'radiation') {
                // Radiation mutates/kills animals, irradiates nearby cells
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    if (isAnimal(grid[nr][nc2].type) && Math.random()<0.03) grid[nr][nc2] = makeCell('bone');
                    grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 2, 2000);
                  }
                }
                grid[r][c].color = packRGBA(randInt(80,160), randInt(200,255), randInt(0,60), 200);
              }
              if (t === 'neutron') {
                // Neutron passes through solids, triggers nuclear reactions with uranium
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    if (grid[nr][nc2].type === 'uranium' && Math.random()<0.1) {
                      grid[nr][nc2] = makeCell('explosion');
                    }
                  }
                }
                grid[r][c].color = packRGBA(randInt(180,220), randInt(180,220), randInt(240,255), 200);
              }
              if (t === 'proton') {
                // Proton heats things up, reacts with neutron
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 4, 2000);
                    if (grid[nr][nc2].type === 'neutron' && Math.random()<0.2) {
                      grid[r][c] = makeCell('plasma'); grid[nr][nc2] = makeCell('plasma');
                    }
                  }
                }
                grid[r][c].color = packRGBA(randInt(200,255), randInt(100,160), randInt(0,40), 200);
              }
              if (t === 'electric') {
                // Electric shocks animals, ignites flammables, spreads to water
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if (isAnimal(nt) && Math.random()<0.05) grid[nr][nc2] = makeCell('bone');
                    if (isFlammable(nt) && Math.random()<0.04) grid[nr][nc2] = makeCell('fire');
                    if (nt === 'water' && Math.random()<0.05) grid[nr][nc2] = makeCell('electric');
                  }
                }
                grid[r][c].color = packRGBA(randInt(200,255), randInt(220,255), randInt(0,80), 220);
              }
              if (t === 'lightning') {
                // Lightning strikes downward, electrocutes animals, ignites flammables
                if (r+1<ROWS && !isEmpty(grid[r+1][c].type)) {
                  const nt = grid[r+1][c].type;
                  if (isAnimal(nt)) grid[r+1][c] = makeCell('bone');
                  if (isFlammable(nt)) grid[r+1][c] = makeCell('fire');
                  grid[r][c] = emptyCell();
                } else if (r+1<ROWS && isEmpty(grid[r+1][c].type)) {
                  // Lightning falls down
                  grid[r+1][c] = { ...cell, updated: true };
                  grid[r][c] = emptyCell();
                }
                grid[r][c] && (grid[r][c].color = packRGBA(randInt(220,255), randInt(220,255), randInt(100,200), 240));
              }
              if (t === 'bless') {
                // Bless heals animals, purifies poison/plague
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if (nt === 'plague' && Math.random()<0.15) grid[nr][nc2] = emptyCell();
                    if (nt === 'poison' && Math.random()<0.15) grid[nr][nc2] = makeCell('water');
                  }
                }
                grid[r][c].color = packRGBA(randInt(220,255), randInt(200,240), randInt(100,180), 200);
              }
              if (t === 'godRay') {
                // GodRay destroys evil (plague, poison, toxic, dioxin), heals animals
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if (['plague','poison','toxic','dioxin','acidGas'].includes(nt) && Math.random()<0.2) grid[nr][nc2] = emptyCell();
                  }
                }
                grid[r][c].color = packRGBA(randInt(240,255), randInt(220,255), randInt(100,160), 210);
              }
              if (t === 'heatRay') {
                // HeatRay superheats everything it touches
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 20, 3000);
                    if (isFlammable(grid[nr][nc2].type) && Math.random()<0.1) grid[nr][nc2] = makeCell('fire');
                    if (isAnimal(grid[nr][nc2].type) && Math.random()<0.05) grid[nr][nc2] = makeCell('bone');
                  }
                }
                grid[r][c].color = packRGBA(randInt(220,255), randInt(60,120), randInt(0,30), 220);
              }
              if (t === 'freezeRay') {
                // FreezeRay instantly freezes liquids, chills everything
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    grid[nr][nc2].temp = Math.max(grid[nr][nc2].temp - 20, -100);
                    if (grid[nr][nc2].type === 'water' && Math.random()<0.2) grid[nr][nc2] = makeCell('ice');
                    if (grid[nr][nc2].type === 'lava' && Math.random()<0.1) grid[nr][nc2] = makeCell('rock');
                  }
                }
                grid[r][c].color = packRGBA(randInt(100,180), randInt(200,255), randInt(240,255), 220);
              }
              if (t === 'explosion') {
                // Explosion destroys everything nearby
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if (nt !== 'empty' && nt !== 'wall' && Math.random()<0.15) {
                      grid[nr][nc2] = Math.random()<0.5 ? makeCell('fire') : emptyCell();
                    }
                  }
                }
                grid[r][c].color = packRGBA(randInt(220,255), randInt(100,180), randInt(0,40), 230);
              }
              if (t === 'cook') {
                // Cook slowly heats food/organics, turns them to ash
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 8, 500);
                    if (isAnimal(grid[nr][nc2].type) && Math.random()<0.02) grid[nr][nc2] = makeCell('ash');
                  }
                }
                grid[r][c].color = packRGBA(randInt(200,240), randInt(140,200), randInt(40,100), 200);
              }
              if (t === 'incinerate') {
                // Incinerate instantly destroys organics and flammables
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const nt = grid[nr][nc2].type;
                    if ((isFlammable(nt)||isAnimal(nt)) && Math.random()<0.15) grid[nr][nc2] = makeCell('ash');
                    grid[nr][nc2].temp = Math.min(grid[nr][nc2].temp + 15, 3000);
                  }
                }
                grid[r][c].color = packRGBA(randInt(200,255), randInt(40,100), randInt(0,20), 230);
              }
              if (t === 'roomTemp') {
                // RoomTemp normalizes temperature of neighbors toward 20°C
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                  const nr = r+dr; const nc2 = c+dc;
                  if (nr>=0&&nr<ROWS&&nc2>=0&&nc2<COLS) {
                    const diff = grid[nr][nc2].temp - 20;
                    grid[nr][nc2].temp -= diff * 0.1;
                  }
                }
                grid[r][c].color = packRGBA(randInt(100,160), randInt(180,220), randInt(200,240), 160);
              }
            }
          }
        } // end isGas

        // ── Food physics (powder-like, fall with gravity) ─────────────────────
        else if (['meat','foodSalt','sugar','flour','egg','yolk','dough','butter','cheese','chocolate','grape','spice','herb','lettuce','pickle','tomato','sauce','pumpkin','corn','potato','yeast','bread','toast','gingerbread','wheat','rice','candy','coffeeBean','nut','nutOil','bakingSoda','yogurt','iceCream','beans'].includes(t)) {
          // Food falls with gravity, falls through gas
          let moved = false;
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
            moved = true;
          } else if (r + 1 < ROWS && isGas(grid[r + 1][c].type)) {
            const tmp = grid[r + 1][c];
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = { ...tmp, updated: true };
            moved = true;
          }
          if (!moved) grid[r][c].updated = true;

          // Food-specific behaviors
          if (t === 'meat' && cell.temp > 150) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'egg' && cell.temp > 80) { grid[r][c] = makeCell('yolk'); grid[r][c].updated = true; }
          if (t === 'yolk' && cell.temp > 100) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'butter' && cell.temp > 40) {
            // Butter melts into nutOil-like liquid
            grid[r][c] = makeCell('nutOil'); grid[r][c].updated = true;
          }
          if (t === 'iceCream' && cell.temp > 5) {
            // Ice cream melts into milk
            grid[r][c] = makeCell('milk'); grid[r][c].updated = true;
          }
          if (t === 'chocolate' && cell.temp > 35) {
            // Chocolate melts into sauce-like liquid
            grid[r][c] = makeCell('sauce'); grid[r][c].updated = true;
          }
          if (t === 'dough') {
            // Dough + yeast nearby = rises (becomes bread when heated)
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'yeast' && Math.random() < 0.001) {
                grid[r][c] = makeCell('bread'); grid[r][c].updated = true;
              }
            }
            if (cell.temp > 180) { grid[r][c] = makeCell('bread'); grid[r][c].updated = true; }
          }
          if (t === 'bread' && cell.temp > 200) { grid[r][c] = makeCell('toast'); grid[r][c].updated = true; }
          if (t === 'toast' && cell.temp > 300) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'wheat') {
            // Wheat + water = flour
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.005) {
                grid[r][c] = makeCell('flour'); grid[r][c].updated = true;
              }
            }
          }
          if (t === 'flour') {
            // Flour + water = dough
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.003) {
                grid[r][c] = makeCell('dough'); grid[r][c].updated = true;
              }
            }
          }
          if (t === 'yeast' && cell.temp > 60) { grid[r][c] = emptyCell(); } // yeast dies when too hot
          if (t === 'grape') {
            // Grape ferments into alcohol over time
            if (cell.temp > 20 && Math.random() < 0.0002) { grid[r][c] = makeCell('alcohol'); grid[r][c].updated = true; }
          }
          if (t === 'tomato' && cell.temp > 100) { grid[r][c] = makeCell('sauce'); grid[r][c].updated = true; }
          if (t === 'potato' && cell.temp > 150) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'corn' && cell.temp > 150) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'pumpkin' && cell.temp > 150) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'candy') {
            // Candy cycles colors
            grid[r][c].color = packRGBA(randInt(180,255), randInt(50,200), randInt(100,255));
            if (cell.temp > 80) { grid[r][c] = makeCell('sugar'); grid[r][c].updated = true; }
          }
          if (t === 'sugar' && cell.temp > 180) { grid[r][c] = makeCell('caramel'); grid[r][c].updated = true; }
          if (t === 'coffeeBean' && cell.temp > 200) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'nutOil' && cell.temp > 200) { grid[r][c] = makeCell('fire'); grid[r][c].updated = true; }
          if (t === 'bakingSoda') {
            // Baking soda + acid = foam
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'acid' || grid[nr][nc2].type === 'vinegar') && Math.random() < 0.1) {
                grid[r][c] = makeCell('foam'); grid[r][c].updated = true;
                grid[nr][nc2] = makeCell('co2');
              }
            }
          }
          if (t === 'yogurt' && cell.temp > 80) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'cheese' && cell.temp > 120) { grid[r][c] = makeCell('oil'); grid[r][c].updated = true; }
          if (t === 'gingerbread' && cell.temp > 250) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'rice') {
            // Rice absorbs water and expands
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.01) {
                grid[r][c].color = packRGBA(randInt(235,255), randInt(235,255), randInt(220,245));
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (t === 'beans') {
            // Beans + water = soft beans
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.005) {
                grid[r][c].color = packRGBA(randInt(150,190), randInt(90,130), randInt(50,80));
              }
            }
          }
          if (t === 'sauce') {
            // Sauce is liquid-like, spreads
            if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          if (t === 'nutOil') {
            // Nut oil spreads like liquid
            if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          if (t === 'herb') {
            // Herb emits fragrance
            if (Math.random() < 0.001 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              grid[r - 1][c] = makeCell('fragrance');
            }
          }
          if (t === 'spice' && cell.temp > 200) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'pickle') {
            // Pickle slowly dissolves in water
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.001) {
                grid[r][c] = makeCell('vinegar'); grid[r][c].updated = true;
              }
            }
          }
          if (t === 'lettuce' && cell.temp > 80) { grid[r][c] = makeCell('ash'); grid[r][c].updated = true; }
          if (t === 'foodSalt') {
            // Food salt dissolves in water
            for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.01) {
                grid[r][c] = emptyCell();
                grid[nr][nc2] = makeCell('saltWater');
                break;
              }
            }
          }
        }

        // ── Plant growth ──────────────────────────────────────────────────────
        else if (t === 'plant') {
          if (Math.random() < 0.002) {
            const dirs = [[-1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (isEmpty(grid[nr][nc2].type) || grid[nr][nc2].type === 'water')) {
              grid[nr][nc2] = makeCell('plant');
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'grass') {
          if (Math.random() < 0.001) {
            const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'dirt') {
              grid[nr][nc2] = makeCell('grass');
            }
          }
          // Grass occasionally drops seeds
          if (Math.random() < 0.0002 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = makeCell('seeds');
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'algae') {
          if (Math.random() < 0.002) {
            const dirs = [[-1,0],[0,-1],[0,1],[1,0]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water') {
              grid[nr][nc2] = makeCell('algae');
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'sapling') {
          // Sapling grows upward into plant
          if (Math.random() < 0.002 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('plant');
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'cactus') {
          // Cactus occasionally drops seeds
          if (Math.random() < 0.0001 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = makeCell('seeds');
          }
          if (cell.temp > 200) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'kelp') {
          // Kelp grows upward in water
          if (Math.random() < 0.003 && r - 1 >= 0 && grid[r - 1][c].type === 'water') {
            grid[r - 1][c] = makeCell('kelp');
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'coral') {
          if (Math.random() < 0.001) {
            const dirs = [[-1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water') {
              grid[nr][nc2] = makeCell('coral');
            }
          }
        }

        else if (t === 'vine') {
          if (Math.random() < 0.002) {
            const dirs = [[-1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,0]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = makeCell('vine');
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'bambooPlant') {
          if (Math.random() < 0.003 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('bambooPlant');
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'petal') {
          // Petals fall and release pollen
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.01) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (Math.random() < 0.001 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('pollen');
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        // ── Cell: microorganism, divides and evolves ──────────────────────────
        else if (t === 'cell') {
          // Cells divide in water
          if (Math.random() < 0.003) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (isEmpty(grid[nr][nc2].type) || grid[nr][nc2].type === 'water' || grid[nr][nc2].type === 'primordialSoup')) {
              grid[nr][nc2] = makeCell('cell');
            }
          }
          // Cells can evolve into worms
          if (Math.random() < 0.0001) { grid[r][c] = makeCell('worm'); }
          // Cells die in acid
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.05) {
              grid[r][c] = emptyCell();
            }
          }
          if (cell.temp > 60) { grid[r][c] = emptyCell(); }
          // Cells fall slowly
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.1) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
        }

        // ── Plague: spreads aggressively, infects organics ────────────────────
        else if (t === 'plague') {
          if (Math.random() < 0.005) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if (isEmpty(nt) || nt === 'water') {
                grid[nr][nc2] = makeCell('plague');
              } else if (isAnimal(nt) && Math.random() < 0.1) {
                grid[nr][nc2] = makeCell('plague');
              } else if ((nt === 'plant' || nt === 'grass' || nt === 'algae') && Math.random() < 0.05) {
                grid[nr][nc2] = makeCell('plague');
              }
            }
          }
          // Plague falls
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.3) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          // Plague dies in fire or acid
          if (cell.temp > 100) { grid[r][c] = emptyCell(); }
        }

        // ── Worm: burrows through dirt, leaves tunnels ────────────────────────
        else if (t === 'worm') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.05) {
            // Worms burrow: move through dirt/mud
            const tryDirs: [number,number][] = [[1,0],[0,dir],[0,-dir],[-1,0]];
            for (const [dr, dc] of tryDirs) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (isEmpty(nt) || nt === 'dirt' || nt === 'mud' || nt === 'mulch' || nt === 'sand' || nt === 'wheat' || nt === 'flour' || nt === 'potato' || nt === 'beans' || nt === 'corn') {
                  grid[nr][nc2] = { ...cell, dir, updated: true };
                  grid[r][c] = emptyCell();
                  break;
                }
              }
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Flea: jumps randomly, very fast ──────────────────────────────────
        else if (t === 'flea') {
          if (Math.random() < 0.15) {
            // Fleas jump: move 2-4 cells in random direction
            const jumpX = (Math.random() < 0.5 ? 1 : -1) * randInt(2, 4);
            const jumpY = -randInt(1, 3); // fleas jump up
            const nr = r + jumpY; const nc2 = c + jumpX;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            } else if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
              grid[r + 1][c] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Termite: eats wood/plant, builds tunnels ──────────────────────────
        else if (t === 'termite') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.05) {
            const tryDirs: [number,number][] = [[0,dir],[1,0],[0,-dir],[-1,0]];
            for (const [dr, dc] of tryDirs) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
                const nt = grid[nr][nc2].type;
                if (isEmpty(nt)) {
                  grid[nr][nc2] = { ...cell, dir, updated: true };
                  grid[r][c] = emptyCell();
                  break;
                } else if (nt === 'wood' || nt === 'plant' || nt === 'bambooPlant' || nt === 'sapling' || nt === 'bread' || nt === 'flour' || nt === 'wheat' || nt === 'dough') {
                  // Eat the wood/food
                  grid[nr][nc2] = { ...cell, dir: -dir, updated: true };
                  grid[r][c] = emptyCell();
                  break;
                }
              }
            }
          }
          // Termites fall
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.3) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Ant: walks on surfaces, carries seeds ─────────────────────────────
        else if (t === 'ant') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.08) {
            // Walk horizontally on ground
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type) && r + 1 < ROWS && !isEmpty(grid[r + 1][nc2].type)) {
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type) && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
              // Climb up
              grid[r - 1][c] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else {
              // Reverse direction
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          // Ants eat sugar, candy, bread crumbs, honey
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((nt === 'sugar' || nt === 'candy' || nt === 'bread' || nt === 'honey' || nt === 'gingerbread' || nt === 'yolk') && Math.random() < 0.05) {
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          // Ants fall with gravity
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.5) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Spider: climbs walls, drops silk (vine) ───────────────────────────
        else if (t === 'spider') {
          if (Math.random() < 0.04) {
            const dirs: [number,number][] = [[-1,0],[0,1],[0,-1],[1,0],[-1,1],[-1,-1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // Spider drops vine (silk) occasionally
          if (Math.random() < 0.002 && r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = makeCell('vine');
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Fly: moves fast in all directions, avoids solids ─────────────────
        else if (t === 'fly') {
          if (Math.random() < 0.2) {
            const dirs: [number,number][] = [[-1,0],[1,0],[0,1],[0,-1],[-1,1],[-1,-1],[1,1],[1,-1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Firefly: flies and glows, emits light (color pulse) ───────────────
        else if (t === 'firefly') {
          if (Math.random() < 0.1) {
            const dirs: [number,number][] = [[-1,0],[1,0],[0,1],[0,-1],[-1,1],[-1,-1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // Glow effect: pulse color
          if (tickRef.current % 20 < 10) {
            grid[r][c].color = packRGBA(randInt(200,255), randInt(230,255), randInt(10,50));
          } else {
            grid[r][c].color = packRGBA(randInt(60,100), randInt(80,120), randInt(10,30));
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Bee: flies, pollinates flowers, makes honey ───────────────────────
        else if (t === 'bee') {
          if (Math.random() < 0.12) {
            const dirs: [number,number][] = [[-1,0],[1,0],[0,1],[0,-1],[-1,1],[-1,-1],[1,1],[1,-1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // Bee deposits honey near flowers/pollen
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              if ((grid[nr][nc2].type === 'pollen' || grid[nr][nc2].type === 'petal') && Math.random() < 0.01) {
                grid[nr][nc2] = makeCell('honey');
              }
            }
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── StinkBug: walks slowly, emits toxic gas ───────────────────────────
        else if (t === 'stinkBug') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.04) {
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          // Emit toxic gas upward
          if (Math.random() < 0.005 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('toxic');
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.3) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Human: walks, builds, avoids fire ────────────────────────────────
        else if (t === 'human') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.06) {
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else if (nc2 >= 0 && nc2 < COLS && r - 1 >= 0 && isEmpty(grid[r - 1][nc2].type) && !isEmpty(grid[r][nc2].type)) {
              // Climb over obstacle
              grid[r - 1][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          // Humans flee fire
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'fire') {
              // Run away from fire
              const fleeDir = dc !== 0 ? -dc : (Math.random() < 0.5 ? 1 : -1);
              const fnc = c + fleeDir;
              if (fnc >= 0 && fnc < COLS && isEmpty(grid[r][fnc].type)) {
                grid[r][fnc] = { ...cell, dir: fleeDir, updated: true };
                grid[r][c] = emptyCell();
              }
            }
          }
          // Humans eat food items
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((['bread','toast','meat','egg','cheese','potato','corn','rice','beans','tomato','lettuce','grape','candy','yogurt','iceCream','gingerbread','nut','coffeeBean'] as ElementType[]).includes(nt) && Math.random() < 0.03) {
                grid[nr][nc2] = emptyCell(); // human eats the food
              }
            }
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.5) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Bird: flies upward, swoops down for food ──────────────────────────
        else if (t === 'bird') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.15) {
            // Birds fly: prefer upward movement
            const flyDirs: [number,number][] = [[-1,dir],[-1,0],[0,dir],[0,-dir],[1,dir]];
            let moved = false;
            for (const [dr, dc] of flyDirs) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
                grid[nr][nc2] = { ...cell, dir: dc !== 0 ? dc : dir, updated: true };
                grid[r][c] = emptyCell();
                moved = true;
                break;
              }
            }
            if (!moved) grid[r][c] = { ...cell, dir: -dir };
          }
          // Birds eat worms/seeds and food items
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((nt === 'worm' || nt === 'seeds' || nt === 'flea' || nt === 'corn' || nt === 'wheat' || nt === 'rice' || nt === 'bread' || nt === 'nut' || nt === 'grape') && Math.random() < 0.05) {
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Rat: scurries fast, eats food/seeds, gnaws wood ──────────────────
        else if (t === 'rat') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.1) {
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else if (nc2 >= 0 && nc2 < COLS && (grid[r][nc2].type === 'seeds' || grid[r][nc2].type === 'plant' || grid[r][nc2].type === 'meat' || grid[r][nc2].type === 'bread' || grid[r][nc2].type === 'cheese' || grid[r][nc2].type === 'potato' || grid[r][nc2].type === 'corn' || grid[r][nc2].type === 'beans' || grid[r][nc2].type === 'tomato' || grid[r][nc2].type === 'ketchup')) {
              // Eat food
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.5) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Frog: hops, lives near water, eats flies/fleas ───────────────────
        else if (t === 'frog') {
          if (Math.random() < 0.05) {
            // Frogs hop: jump 1-2 cells
            const hopX = (Math.random() < 0.5 ? 1 : -1) * randInt(1, 2);
            const hopY = -randInt(0, 1);
            const nr = r + hopY; const nc2 = c + hopX;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          // Frogs eat flies, fleas and small insects
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((nt === 'fly' || nt === 'flea' || nt === 'bee' || nt === 'worm' || nt === 'slug' || nt === 'herb' || nt === 'lettuce') && Math.random() < 0.08) {
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.4) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Fish: swims in water, schools together ────────────────────────────
        else if (t === 'fish') {
          const dir = cell.dir ?? 1;
          // Fish only move in water
          const inWater = r + 1 < ROWS && (grid[r + 1][c].type === 'water' || grid[r][c].type === 'water');
          if (Math.random() < 0.1) {
            const swimDirs: [number,number][] = [[0,dir],[0,-dir],[-1,dir],[1,dir],[-1,0],[1,0]];
            let moved = false;
            for (const [dr, dc] of swimDirs) {
              const nr = r + dr; const nc2 = c + dc;
              if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water') {
                grid[nr][nc2] = { ...cell, dir: dc !== 0 ? dc : dir, updated: true };
                grid[r][c] = makeCell('water');
                moved = true;
                break;
              }
            }
            if (!moved && isEmpty(grid[r][c].type) === false) {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          // Fish eat algae and water plants
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'algae' || grid[nr][nc2].type === 'kelp' || grid[nr][nc2].type === 'worm' || grid[nr][nc2].type === 'rice') && Math.random() < 0.02) {
              grid[nr][nc2] = makeCell('water');
            }
          }
          // Fish die out of water
          if (!inWater && Math.random() < 0.01) { grid[r][c] = makeCell('bone'); }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Slug: moves very slowly, leaves slime trail ───────────────────────
        else if (t === 'slug') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.02) {
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
              // Leave slime trail
              grid[r][c] = makeCell('slime');
              grid[r][nc2] = { ...cell, dir, updated: true };
            } else {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          // Slugs eat lettuce, herb, mushroom, plant
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((nt === 'lettuce' || nt === 'herb' || nt === 'plant' || nt === 'grass' || nt === 'petal' || nt === 'mushroom') && Math.random() < 0.04) {
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.3) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Snail: moves very slowly, has shell (solid), retreats when hot ────
        else if (t === 'snail') {
          const dir = cell.dir ?? 1;
          if (Math.random() < 0.01) {
            const nc2 = c + dir;
            if (nc2 >= 0 && nc2 < COLS && isEmpty(grid[r][nc2].type)) {
              grid[r][nc2] = { ...cell, dir, updated: true };
              grid[r][c] = emptyCell();
            } else {
              grid[r][c] = { ...cell, dir: -dir };
            }
          }
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type) && Math.random() < 0.2) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          }
          if (cell.temp > 100) { grid[r][c] = makeCell('bone'); }
          grid[r][c].updated = true;
        }

        // ── Bone: inert, falls like powder ────────────────────────────────────
        else if (t === 'bone') {
          if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) {
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = emptyCell();
          } else if (r + 1 < ROWS && isLiquid(grid[r + 1][c].type)) {
            const tmp = grid[r + 1][c];
            grid[r + 1][c] = { ...cell, updated: true };
            grid[r][c] = { ...tmp, updated: true };
          } else {
            const dir = Math.random() < 0.5 ? 1 : -1;
            const nc1 = c + dir;
            if (r + 1 < ROWS && nc1 >= 0 && nc1 < COLS && isEmpty(grid[r + 1][nc1].type)) {
              grid[r + 1][nc1] = { ...cell, updated: true };
              grid[r][c] = emptyCell();
            }
          }
          grid[r][c].updated = true;
        }

        // ── Legacy plant types ────────────────────────────────────────────────
        else if (t === 'plant' || t === 'vine' || t === 'algae') {
          if (Math.random() < 0.002) {
            const dirs = t === 'vine' ? [[-1,0],[0,-1],[0,1],[-1,-1],[-1,1]] : [[-1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              if (isEmpty(grid[nr][nc2].type) || grid[nr][nc2].type === 'water') {
                grid[nr][nc2] = makeCell(t);
              }
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'bamboo') {
          if (Math.random() < 0.003 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('bamboo');
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('fire'); }
        }

        // ── New Solid behaviors ───────────────────────────────────────────────
        else if (t === 'wall') {
          // Wall is indestructible — resists acid and heat
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid') {
              grid[nr][nc2] = emptyCell(); // wall destroys acid
            }
          }
        }

        else if (t === 'stainedGlass') {
          // Stained glass refracts light — emits colorful sparks when hit by fire
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'fire' && Math.random() < 0.05) {
              grid[r][c].color = packRGBA(randInt(100,255), randInt(100,255), randInt(100,255), 200);
              if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('spark');
            }
          }
          if (cell.temp > 900) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'ruins') {
          // Ruins crumble slowly into gravel
          if (Math.random() < 0.0002) { grid[r][c] = makeCell('gravel'); }
          // Ruins can have plants grow on them
          if (Math.random() < 0.0001 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('lichen');
          }
        }

        else if (t === 'adobe') {
          // Adobe crumbles in water
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.003) {
              grid[r][c] = makeCell('mud');
            }
          }
          if (cell.temp > 600) { grid[r][c] = makeCell('ceramic'); }
        }

        else if (t === 'straw') {
          // Straw burns very fast and spreads fire
          if (cell.temp > 60) { grid[r][c] = makeCell('fire'); }
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'fire' && Math.random() < 0.1) {
              grid[r][c] = makeCell('fire');
            }
          }
        }

        else if (t === 'porcelain') {
          // Porcelain shatters into sand when hit by heavy things falling on it
          if (r - 1 >= 0 && (grid[r - 1][c].type === 'rock' || grid[r - 1][c].type === 'gravel' || grid[r - 1][c].type === 'metal') && Math.random() < 0.01) {
            grid[r][c] = makeCell('sand');
          }
          if (cell.temp > 1200) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'paper') {
          // Paper absorbs water and becomes soggy (mud-colored)
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'water' && Math.random() < 0.01) {
              grid[r][c].color = packRGBA(randInt(180,210), randInt(170,200), randInt(140,170));
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'plastic') {
          // Plastic floats on water (lighter than water) — handled by not sinking
          // Plastic melts into oil when hot
          if (cell.temp > 200) { grid[r][c] = makeCell('oil'); }
          // Plastic is immune to acid
        }

        else if (t === 'cloth') {
          // Cloth absorbs liquids — changes color when wet
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if (nt === 'dye' && Math.random() < 0.05) {
                grid[r][c].color = grid[nr][nc2].color; // cloth absorbs dye color
                grid[nr][nc2] = emptyCell();
              }
              if (nt === 'blood' && Math.random() < 0.05) {
                grid[r][c].color = packRGBA(randInt(140,180), randInt(10,30), randInt(10,30));
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'insulation') {
          // Insulation blocks heat transfer — cools neighbors slightly
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              grid[nr][nc2].temp = Math.max(grid[nr][nc2].temp - 2, 20);
            }
          }
          if (cell.temp > 300) { grid[r][c] = makeCell('toxic'); }
        }

        else if (t === 'sponge') {
          // Sponge absorbs water and liquids, expands (color change)
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              const nt = grid[nr][nc2].type;
              if ((nt === 'water' || nt === 'juice' || nt === 'milk' || nt === 'soda') && Math.random() < 0.05) {
                grid[r][c].color = packRGBA(randInt(160,200), randInt(180,220), randInt(60,100)); // wet sponge
                grid[nr][nc2] = emptyCell(); // absorb the liquid
              }
            }
          }
          // Sponge releases water when heated
          if (cell.temp > 80 && Math.random() < 0.01) {
            if (r + 1 < ROWS && isEmpty(grid[r + 1][c].type)) grid[r + 1][c] = makeCell('water');
          }
        }

        else if (t === 'bambooSolid') {
          // Bamboo grows upward slowly
          if (Math.random() < 0.002 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('bambooSolid');
          }
          if (cell.temp > 120) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'iron') {
          // Iron rusts near water — turns orange-brown
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (grid[nr][nc2].type === 'water' || grid[nr][nc2].type === 'saltWater') && Math.random() < 0.001) {
              grid[r][c].color = packRGBA(randInt(160,200), randInt(70,110), randInt(20,50));
            }
          }
          if (cell.temp > 1200) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'steel') {
          // Steel is very strong — resists acid better than iron
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.001) {
              grid[nr][nc2] = emptyCell(); // steel resists acid
            }
          }
          if (cell.temp > 1400) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'zinc') {
          // Zinc corrodes in acid, releases hydrogen gas
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.02) {
              grid[r][c] = emptyCell();
              if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('hydrogen');
            }
          }
          if (cell.temp > 900) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'silver') {
          // Silver tarnishes near sulfur — turns dark
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'sulfur' && Math.random() < 0.005) {
              grid[r][c].color = packRGBA(randInt(60,100), randInt(60,100), randInt(60,100));
            }
          }
          if (cell.temp > 950) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'tin') {
          // Tin melts at low temperature, becomes liquid metal (lava)
          if (cell.temp > 230) { grid[r][c] = makeCell('lava'); }
          // Tin pest: crumbles into powder in extreme cold
          if (cell.temp < -30 && Math.random() < 0.001) { grid[r][c] = makeCell('ash'); }
        }

        else if (t === 'lead') {
          // Lead is toxic to animals nearby
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isAnimal(grid[nr][nc2].type) && Math.random() < 0.002) {
              grid[nr][nc2] = makeCell('bone');
            }
          }
          if (cell.temp > 327) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'nickel') {
          // Nickel is magnetic — attracts iron particles
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'iron' && Math.random() < 0.01) {
              // Pull iron toward nickel
              const midR = Math.round((r + nr) / 2);
              const midC = Math.round((c + nc2) / 2);
              if (isEmpty(grid[midR][midC].type)) {
                grid[midR][midC] = makeCell('iron');
                grid[nr][nc2] = emptyCell();
              }
            }
          }
          if (cell.temp > 1450) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'aluminum') {
          // Aluminum reacts with acid violently — produces hydrogen
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.05) {
              grid[r][c] = emptyCell();
              if (r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) grid[r - 1][c] = makeCell('hydrogen');
            }
          }
          if (cell.temp > 660) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'tungsten') {
          // Tungsten has highest melting point — only melts at extreme heat
          if (cell.temp > 3400) { grid[r][c] = makeCell('lava'); }
          // Tungsten glows orange when very hot
          if (cell.temp > 2000) {
            grid[r][c].color = packRGBA(randInt(200,240), randInt(100,150), randInt(10,40));
          }
        }

        else if (t === 'gallium') {
          // Gallium melts at body temperature (29°C) — becomes liquid
          if (cell.temp > 29) { grid[r][c] = makeCell('lava'); }
          // Gallium is shiny silver when solid
          grid[r][c].color = packRGBA(randInt(160,200), randInt(200,240), randInt(220,255), 220);
        }

        else if (t === 'dryIce') {
          // Dry ice sublimates — releases CO2 gas constantly
          if (Math.random() < 0.02 && r - 1 >= 0 && isEmpty(grid[r - 1][c].type)) {
            grid[r - 1][c] = makeCell('co2');
          }
          // Dry ice freezes nearby liquids
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS) {
              grid[nr][nc2].temp = Math.max(grid[nr][nc2].temp - 10, -80);
              if (isLiquid(grid[nr][nc2].type) && grid[nr][nc2].type !== 'lava' && Math.random() < 0.02) {
                grid[nr][nc2] = makeCell('ice');
              }
            }
          }
          // Dry ice slowly disappears
          if (Math.random() < 0.001) { grid[r][c] = emptyCell(); }
          if (cell.temp > 0) { grid[r][c] = makeCell('co2'); }
        }

        else if (t === 'skin') {
          // Skin is organic — burns, bleeds when near fire
          if (cell.temp > 60 && Math.random() < 0.01) { grid[r][c] = makeCell('fire'); }
          // Skin near acid dissolves
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'acid' && Math.random() < 0.05) {
              grid[r][c] = makeCell('blood');
            }
          }
          // Skin near plague gets infected
          for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && grid[nr][nc2].type === 'plague' && Math.random() < 0.01) {
              grid[r][c] = makeCell('plague');
            }
          }
        }

        else if (t === 'ice') {
          if (cell.temp > 5) { grid[r][c] = makeCell('water'); }
        }

        else if (t === 'crystal') {
          if (cell.temp > 800) { grid[r][c] = makeCell('glass'); }
        }

        else if (t === 'wax') {
          if (cell.temp > 60) { grid[r][c] = makeCell('oil'); }
        }

        else if (t === 'coal') {
          if (cell.temp > 300) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'copper') {
          if (cell.temp > 1000) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'gold') {
          if (cell.temp > 1000) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'seed') {
          if (r + 1 < ROWS && (grid[r + 1][c].type === 'dirt' || grid[r + 1][c].type === 'mud' || grid[r + 1][c].type === 'mulch') && Math.random() < 0.005) {
            grid[r][c] = makeCell('plant');
          }
        }

        else if (t === 'fungus') {
          if (Math.random() < 0.001) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && isEmpty(grid[nr][nc2].type)) {
              grid[nr][nc2] = makeCell('fungus');
            }
          }
        }

        else if (t === 'mycelium') {
          if (Math.random() < 0.001) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (isEmpty(grid[nr][nc2].type) || grid[nr][nc2].type === 'dirt')) {
              grid[nr][nc2] = makeCell('mycelium');
            }
          }
        }

        else if (t === 'moss') {
          if (Math.random() < 0.0005) {
            const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
            const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
            const nr = r + dr; const nc2 = c + dc;
            if (nr >= 0 && nr < ROWS && nc2 >= 0 && nc2 < COLS && (isEmpty(grid[nr][nc2].type) || grid[nr][nc2].type === 'rock')) {
              grid[nr][nc2] = makeCell('moss');
            }
          }
          if (cell.temp > 80) { grid[r][c] = makeCell('fire'); }
        }

        else if (t === 'glass') {
          if (cell.temp > 1200) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'rubber') {
          if (cell.temp > 300) { grid[r][c] = makeCell('smoke'); }
        }

        else if (t === 'ceramic') {
          if (cell.temp > 1500) { grid[r][c] = makeCell('lava'); }
        }

        else if (t === 'concrete') {
          if (cell.temp > 1200) { grid[r][c] = makeCell('rock'); }
        }

        else if (t === 'obsidian') {
          if (cell.temp > 1500) { grid[r][c] = makeCell('lava'); }
        }
      }
    }
    tickRef.current++;
  }, []);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imageData = ctx.createImageData(COLS * PIXEL, ROWS * PIXEL);
    const data = imageData.data;
    const grid = gridRef.current;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (cell.type === 'empty') continue;
        const packed = cell.color;
        const pr = packed & 0xff;
        const pg = (packed >> 8) & 0xff;
        const pb = (packed >> 16) & 0xff;
        const pa = (packed >> 24) & 0xff;

        for (let py = 0; py < PIXEL; py++) {
          for (let px = 0; px < PIXEL; px++) {
            const idx = ((r * PIXEL + py) * COLS * PIXEL + (c * PIXEL + px)) * 4;
            data[idx] = pr;
            data[idx + 1] = pg;
            data[idx + 2] = pb;
            data[idx + 3] = pa === 0 ? 255 : pa;
          }
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, []);

  useEffect(() => {
    let lastTime = 0;
    const loop = (time: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const dt = time - lastTime;
      if (dt < 16) return;
      lastTime = time;
      if (!pausedRef.current) simulate();
      render();
      frameCount.current++;
      if (time - lastTpsTime.current >= 1000) {
        tpsRef.current = frameCount.current;
        setTps(frameCount.current);
        frameCount.current = 0;
        lastTpsTime.current = time;
      }
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [simulate, render]);

  const clearGrid = () => {
    const grid = gridRef.current;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        grid[r][c] = emptyCell();
  };

  const currentCategory = CATEGORIES.find(cat => cat.name === activeCategory);

  const toolBtnStyle = (tool: ToolType, bgColor: string) => ({
    fontFamily: '"Press Start 2P", monospace',
    fontSize: '9px',
    padding: '4px 8px',
    border: '2px solid',
    borderColor: activeTool === tool ? '#fff' : '#555',
    backgroundColor: activeTool === tool ? bgColor : '#222',
    color: activeTool === tool ? '#fff' : '#aaa',
    cursor: 'pointer',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    imageRendering: 'pixelated' as const,
  });

  const catBtnStyle = (cat: string) => ({
    fontFamily: '"Press Start 2P", monospace',
    fontSize: '8px',
    padding: '4px 8px',
    border: '2px solid',
    borderColor: activeCategory === cat ? '#fff' : '#444',
    backgroundColor: activeCategory === cat ? '#333' : '#111',
    color: activeCategory === cat ? '#fff' : '#888',
    cursor: 'pointer',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    whiteSpace: 'nowrap' as const,
  });

  const elemBtnStyle = (el: ElementDef) => ({
    fontFamily: '"Press Start 2P", monospace',
    fontSize: '7px',
    padding: '3px 6px',
    border: '2px solid',
    borderColor: selectedElement === el.type ? '#fff' : '#444',
    backgroundColor: selectedElement === el.type ? el.color : '#1a1a1a',
    color: selectedElement === el.type ? '#fff' : '#ccc',
    cursor: 'pointer',
    textTransform: 'capitalize' as const,
    letterSpacing: '0.3px',
    whiteSpace: 'nowrap' as const,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#000', fontFamily: '"Press Start 2P", monospace', overflow: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        .sandboxx-canvas { image-rendering: pixelated; image-rendering: crisp-edges; cursor: crosshair; }
        .sandboxx-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; background: #111; }
        .sandboxx-scrollbar::-webkit-scrollbar-thumb { background: #444; }
      `}</style>

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', backgroundColor: '#000' }}>
        <canvas
          ref={canvasRef}
          width={COLS * PIXEL}
          height={ROWS * PIXEL}
          className="sandboxx-canvas"
          style={{ width: '100%', height: '100%', display: 'block' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
        <div style={{ position: 'absolute', bottom: 4, left: 4, color: '#fff', fontSize: '8px', fontFamily: '"Press Start 2P", monospace', textShadow: '1px 1px 0 #000', pointerEvents: 'none', lineHeight: '1.8' }}>
          <div>x{mousePos.x},y{mousePos.y}</div>
          <div>{tps}tps</div>
        </div>
      </div>

      <div style={{ backgroundColor: '#111', borderTop: '2px solid #333', padding: '4px 6px', display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
        {/* Row 1: Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={clearGrid} style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '12px', padding: '2px 8px', border: '2px solid #555', backgroundColor: '#222', color: '#fff', cursor: 'pointer' }} title="Clear">🗑</button>
          <button onClick={() => setBrushSize(s => Math.max(1, s - 1))} style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '12px', padding: '2px 8px', border: '2px solid #555', backgroundColor: '#222', color: '#fff', cursor: 'pointer' }} title="Decrease cursor size">−</button>
          <span style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: '#aaa', minWidth: '28px', textAlign: 'center' }}>{brushSize}</span>
          <button onClick={() => setBrushSize(s => Math.min(100, s + 1))} style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '12px', padding: '2px 8px', border: '2px solid #555', backgroundColor: '#222', color: '#fff', cursor: 'pointer' }} title="Increase cursor size">+</button>
        </div>

        {/* Row 2: Tool buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTool('erase')} style={toolBtnStyle('erase', '#555')}>Erase</button>
          <button onClick={() => setActiveTool('draw')} style={{ ...toolBtnStyle('draw', '#2a2a5a'), borderColor: activeTool === 'draw' ? '#fff' : '#555' }}>Pick</button>
          <button onClick={() => setActiveTool('heat')} style={toolBtnStyle('heat', '#cc0000')}>Heat</button>
          <button onClick={() => setActiveTool('cool')} style={toolBtnStyle('cool', '#0044cc')}>Cool</button>
        </div>

        {/* Row 3: Category tabs */}
        <div className="sandboxx-scrollbar" style={{ display: 'flex', gap: '3px', overflowX: 'auto', paddingBottom: '2px' }}>
          {CATEGORIES.map(cat => (
            <button key={cat.name} onClick={() => setActiveCategory(cat.name)} style={catBtnStyle(cat.name)}>
              {cat.name}
            </button>
          ))}
        </div>

        {/* Row 4: Element buttons */}
        <div className="sandboxx-scrollbar" style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', overflowY: 'auto', maxHeight: '80px', paddingRight: '2px' }}>
          {currentCategory?.elements.map(el => (
            <button key={el.type} onClick={() => { setSelectedElement(el.type); setActiveTool('draw'); }} style={elemBtnStyle(el)}>
              {el.label}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '2px' }}>
          <span style={{ color: '#fff', fontSize: '7px', fontFamily: '"Press Start 2P", monospace' }}>
            SandBoxx <span style={{ color: '#aaa' }}>v2.0</span>{' '}
            <span style={{ color: '#ff4444', fontSize: '6px' }}>NEW</span>
          </span>
          <span style={{ color: '#555', fontSize: '7px', fontFamily: '"Press Start 2P", monospace' }}>
            Brush: {brushSize}px | {selectedElement}
          </span>
          <button onClick={onClose} style={{ fontFamily: '"Press Start 2P", monospace', fontSize: '7px', padding: '3px 8px', border: '2px solid #555', backgroundColor: '#1a1a1a', color: '#aaa', cursor: 'pointer' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
