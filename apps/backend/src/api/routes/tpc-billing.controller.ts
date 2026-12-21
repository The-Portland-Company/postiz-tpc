import {
  Body,
  Controller,
  HttpException,
  Post,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { Organization, User } from '@prisma/client';

@ApiTags('TPC')
@Controller('/tpc/billing')
export class TpcBillingController {
  @Post('/credit-topup')
  async creditTopup(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization,
    @Body() body: { amount_cents?: number },
    @Res({ passthrough: true }) res: Response
  ) {
    // user and org are available for later per-identity mapping.
    void user;
    void org;

    const token = process.env.TPC_MCP_TOKEN;
    if (!token) {
      throw new HttpException('TPC billing proxy not configured', 500);
    }

    const base = process.env.TPC_AUTH_URL || 'https://auth.theportlandcompany.com';
    const url = `${base}/api/billing/credit-topup-pat`;

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(url, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ amount_cents: body?.amount_cents }),
        signal: AbortSignal.timeout(30000),
      });
    } catch {
      throw new HttpException('TPC billing upstream unavailable', 504);
    }

    const text = await upstream.text();
    let payload: unknown = text;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }

    res.status(upstream.status);
    return payload;
  }
}
