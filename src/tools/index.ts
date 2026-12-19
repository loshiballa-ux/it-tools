import { tool as oddsConverter } from './odds-converter';
import { tool as kellyCriterion } from './kelly-criterion';
import { tool as riskRewardCalculator } from './risk-reward-calculator';
import { tool as compoundInterest } from './compound-interest';
import { tool as cssGradientGenerator } from './css-gradient-generator';
import { tool as colorPaletteGenerator } from './color-palette-generator';
import { tool as boxShadowGenerator } from './box-shadow-generator';
import { tool as imageCompressor } from './image-compressor';
import { tool as jsonToTypescript } from './json-to-typescript';
import { tool as wheelOfNames } from './wheel-of-names';
import { tool as pomodoroTimer } from './pomodoro-timer';
import { tool as betJournal } from './bet-journal';
import { tool as bankrollManager } from './bankroll-manager';
import { tool as arbitrageCalculator } from './arbitrage-calculator';
import { tool as valueBetCalculator } from './value-bet-calculator';
import { tool as matchAnalyzer } from './match-analyzer';
import { tool as currencyConverter } from './currency-converter';
import { tool as csvJsonConverter } from './csv-json-converter';
import { tool as imageConverter } from './image-converter';
import { tool as imageToPdf } from './image-to-pdf';
import { tool as base64FileConverter } from './base64-file-converter';
import { tool as base64StringConverter } from './base64-string-converter';


import { tool as xmlToJson } from './xml-to-json';
import { tool as jsonToXml } from './json-to-xml';
import { tool as regexTester } from './regex-tester';
import { tool as markdownToHtml } from './markdown-to-html';
import { tool as ulidGenerator } from './ulid-generator';
import { tool as textDiff } from './text-diff';
import { tool as passwordStrengthAnalyser } from './password-strength-analyser';
import { tool as jsonToCsv } from './json-to-csv';
import { tool as jsonDiff } from './json-diff';
import { tool as yamlToJson } from './yaml-to-json-converter';
import { tool as jsonToYaml } from './json-to-yaml-converter';
import { tool as ipv4SubnetCalculator } from './ipv4-subnet-calculator';
import { tool as slugifyString } from './slugify-string';
import { tool as jsonMinify } from './json-minify';
import { tool as bcrypt } from './bcrypt';
import { tool as caseConverter } from './case-converter';
import { tool as chmodCalculator } from './chmod-calculator';
import { tool as colorConverter } from './color-converter';
import { tool as crontabGenerator } from './crontab-generator';
import { tool as dateTimeConverter } from './date-time-converter';
import { tool as percentageCalculator } from './percentage-calculator';
import { tool as hashText } from './hash-text';
import { tool as hmacGenerator } from './hmac-generator';
import { tool as htmlEntities } from './html-entities';
import { tool as baseConverter } from './integer-base-converter';
import { tool as jsonViewer } from './json-viewer';
import { tool as jwtParser } from './jwt-parser';
import { tool as loremIpsumGenerator } from './lorem-ipsum-generator';
import { tool as mathEvaluator } from './math-evaluator';
import { tool as otpCodeGeneratorAndValidator } from './otp-code-generator-and-validator';
import { tool as qrCodeGenerator } from './qr-code-generator';
import { tool as wifiQrCodeGenerator } from './wifi-qr-code-generator';
import { tool as sqlPrettify } from './sql-prettify';
import { tool as temperatureConverter } from './temperature-converter';
import { tool as textStatistics } from './text-statistics';
import { tool as tokenGenerator } from './token-generator';
import type { ToolCategory } from './tools.types';
import { tool as urlEncoder } from './url-encoder';
import { tool as urlParser } from './url-parser';
import { tool as uuidGenerator } from './uuid-generator';
import { tool as xmlFormatter } from './xml-formatter';
import { tool as yamlViewer } from './yaml-viewer';

export const toolsByCategory: ToolCategory[] = [
  {
    name: 'Finance',
    components: [valueBetCalculator, matchAnalyzer, arbitrageCalculator, kellyCriterion, bankrollManager, betJournal, oddsConverter, riskRewardCalculator, compoundInterest, currencyConverter],
  },
  {
    name: 'Design',
    components: [cssGradientGenerator, colorPaletteGenerator, boxShadowGenerator, imageCompressor],
  },
  {
    name: 'Productivity',
    components: [wheelOfNames, pomodoroTimer],
  },
  {
    name: 'Crypto',
    components: [tokenGenerator, hashText, bcrypt, uuidGenerator, ulidGenerator, hmacGenerator, passwordStrengthAnalyser],
  },
  {
    name: 'Converter',
    components: [
      dateTimeConverter,
      baseConverter,
      base64StringConverter,
      base64FileConverter,
      colorConverter,
      caseConverter,
      yamlToJson,
      jsonToYaml,
      xmlToJson,
      jsonToXml,
      markdownToHtml,
      csvJsonConverter,
    ],
  },
  {
    name: 'Web',
    components: [
      urlEncoder,
      htmlEntities,
      urlParser,
      otpCodeGeneratorAndValidator,
      jwtParser,
      slugifyString,
      jsonDiff,
    ],
  },
  {
    name: 'Images and videos',
    components: [qrCodeGenerator, wifiQrCodeGenerator, imageConverter, imageToPdf],
  },
  {
    name: 'Development',
    components: [
      crontabGenerator,
      jsonViewer,
      jsonMinify,
      jsonToCsv,
      sqlPrettify,
      chmodCalculator,
      xmlFormatter,
      yamlViewer,
      regexTester,
      jsonToTypescript,
    ],
  },
  {
    name: 'Network',
    components: [ipv4SubnetCalculator],
  },
  {
    name: 'Math',
    components: [mathEvaluator, percentageCalculator, temperatureConverter],
  },
  {
    name: 'Text',
    components: [
      loremIpsumGenerator,
      textStatistics,
      textDiff,
    ],
  },
];

export const tools = toolsByCategory.flatMap(({ components }) => components);
export const toolsWithCategory = toolsByCategory.flatMap(({ components, name }) =>
  components.map(tool => ({ category: name, ...tool })),
);
