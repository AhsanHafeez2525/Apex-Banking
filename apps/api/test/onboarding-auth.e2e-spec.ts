import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Onboarding & Auth Flow (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  let challengeId: string;
  let debugCode: string;
  let onboardingToken: string;
  let caseId: string;
  const testPhone = '+923001234567';
  const testCnic = '42101-1234567-1';
  let accessToken: string;
  let refreshToken: string;

  it('1. POST /v1/onboarding/otp - should generate OTP and return challengeId', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/onboarding/otp')
      .send({
        phone: testPhone,
        purpose: 'onboarding',
        consents: [
          { type: 'terms', version: '2026-11' },
          { type: 'nadra_verification', version: '2026-11' },
        ],
      })
      .expect(202);

    expect(res.body.challengeId).toBeDefined();
    expect(res.body.expiresIn).toBe(120);
    expect(res.body.debugCode).toBeDefined();

    challengeId = res.body.challengeId;
    debugCode = res.body.debugCode;
  });

  it('2. POST /v1/onboarding/otp/verify - should verify OTP and issue onboardingToken', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/onboarding/otp/verify')
      .send({
        challengeId,
        phone: testPhone,
        code: debugCode,
      })
      .expect(200);

    expect(res.body.onboardingToken).toBeDefined();
    expect(res.body.next).toBe('kyc');
    onboardingToken = res.body.onboardingToken;
  });

  it('3. POST /v1/onboarding/kyc/init - should initialize KYC case', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/onboarding/kyc/init')
      .send({
        onboardingToken,
      })
      .expect(200);

    expect(res.body.caseId).toBeDefined();
    expect(res.body.status).toBe('started');
    caseId = res.body.caseId;
  });

  it('3b. POST /v1/onboarding/kyc/ocr - should process CNIC OCR', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/onboarding/kyc/ocr')
      .send({})
      .expect(200);

    expect(res.body.cnic).toBeDefined();
    expect(res.body.confidence).toBeGreaterThan(0);
  });

  it('4. POST /v1/onboarding/kyc/verify-nadra - should verify CNIC against Mock NADRA', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/onboarding/kyc/verify-nadra')
      .send({
        caseId,
        cnic: testCnic,
        name: 'Muhammad Hamza',
        dob: '1995-08-14',
        issueDate: '2020-05-10',
      })
      .expect(200);

    expect(res.body.status).toBe('approved');
    expect(res.body.matchScore).toBe(100);
    expect(res.body.next).toBe('device_bind');
    expect(res.body.citizen).toBeDefined();
    expect(res.body.citizen.gender).toBe('MALE');
  });

  it('5. POST /v1/devices - should register device key', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/devices')
      .send({
        deviceId: 'device-test-iphone',
        platform: 'ios',
        model: 'iPhone 15 Pro',
        osVersion: '17.5',
        appVersion: '1.0.0',
      })
      .expect(201);

    expect(res.body.deviceId).toBe('device-test-iphone');
    expect(res.body.status).toBe('pending_pin');
    expect(res.body.pinChallenge).toBeDefined();
  });

  it('6. POST /v1/auth/pin - should reject sequential/weak PIN and accept strong PIN', async () => {
    // Weak PIN: 123456
    await request(app.getHttpServer())
      .post('/v1/auth/pin')
      .send({
        deviceId: 'device-test-iphone',
        pin: '123456',
        confirmPin: '123456',
      })
      .expect(400);

    // Strong PIN: 839201
    const res = await request(app.getHttpServer())
      .post('/v1/auth/pin')
      .send({
        deviceId: 'device-test-iphone',
        pin: '839201',
        confirmPin: '839201',
      })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.customer.status).toBe('active');
    expect(res.body.customer.iban).toContain('PK36BANK');

    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;
  });

  it('7. POST /v1/auth/login - should log in using Phone or CNIC + PIN', async () => {
    // Login with Phone
    const res = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        accountIdentifier: testPhone,
        pin: '839201',
        rememberMe: true,
      })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.customer.phone).toBe(testPhone);

    // Login with CNIC
    const resCnic = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        accountIdentifier: testCnic,
        pin: '839201',
      })
      .expect(200);

    expect(resCnic.body.accessToken).toBeDefined();
  });

  it('8. POST /v1/auth/refresh - should rotate refresh token', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({
        refreshToken,
      })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.refreshToken).not.toBe(refreshToken);
  });

  it('9. GET /v1/auth/me - should return customer profile with Bearer token', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.fullName).toBeDefined();
    expect(res.body.iban).toBeDefined();
    expect(res.body.accountBalance).toBeDefined();
  });

  it('10. POST /v1/auth/pin/change - should change existing PIN', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/pin/change')
      .send({
        accountIdentifier: testPhone,
        currentPin: '839201',
        newPin: '948201',
        confirmPin: '948201',
      })
      .expect(200);

    expect(res.body.success).toBe(true);

    expect(res.body.success).toBe(true);

    // Verify login with new PIN
    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        accountIdentifier: testPhone,
        pin: '948201',
      })
      .expect(200);
  });

  it('11. POST /v1/auth/pin/forgot-request & reset - should handle forgot PIN flow', async () => {
    // 1. Request OTP
    const forgotRes = await request(app.getHttpServer())
      .post('/v1/auth/pin/forgot-request')
      .send({
        phone: testPhone,
        cnic: testCnic,
      })
      .expect(200);

    expect(forgotRes.body.challengeId).toBeDefined();
    expect(forgotRes.body.debugCode).toBeDefined();

    // 2. Reset PIN with OTP
    const resetRes = await request(app.getHttpServer())
      .post('/v1/auth/pin/reset')
      .send({
        challengeId: forgotRes.body.challengeId,
        phone: testPhone,
        otp: forgotRes.body.debugCode,
        newPin: '371948',
        confirmPin: '371948',
      })
      .expect(200);

    expect(resetRes.body.success).toBe(true);

    // 3. Verify login with reset PIN
    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({
        accountIdentifier: testPhone,
        pin: '371948',
      })
      .expect(200);
  });

  it('12. GET /v1/accounts - should return accounts with available & ledger balance (Module 05)', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/accounts')
      .expect(200);

    expect(res.body.data).toBeDefined();
    expect(res.body.data.length).toBeGreaterThan(0);
    const account = res.body.data[0];
    expect(account.balances.available.amount).toBe('1849250.00');
    expect(account.balances.ledger.amount).toBe('1899250.00');
    expect(account.maskedIban).toBe('PK36 SCBL •• 6702');
  });

  it('13. GET /v1/accounts/:id/transactions - should return history with LESCO & Salary credit', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/accounts/acc-0193f-current/transactions')
      .expect(200);

    expect(res.body.data).toBeDefined();
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    expect(res.body.data[0].counterparty.name).toBe('LESCO Electricity Bill');
    expect(res.body.data[0].amount.amount).toBe('18450.00');
    expect(res.body.data[1].counterparty.name).toBe('Salary Credit');
    expect(res.body.data[1].amount.amount).toBe('350000.00');
  });

  it('14. GET /v1/transactions/:id - should return transaction details & timeline', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/transactions/txn-0193-lesco')
      .expect(200);

    expect(res.body.id).toBe('txn-0193-lesco');
    expect(res.body.references.rrn).toBe('602614857302');
    expect(res.body.timeline).toBeDefined();
    expect(res.body.timeline.length).toBeGreaterThan(0);
  });
});
