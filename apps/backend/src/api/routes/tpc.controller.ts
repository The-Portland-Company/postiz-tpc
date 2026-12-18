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
@Controller('/tpc/mcp')
export class TpcController {
  @Post('/')
  async proxy(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() org: Organization,
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response
  ) {
    // user and org are available for later per-identity mapping.
    void user;
    void org;

    const url = process.env.TPC_MCP_URL;
    const token = process.env.TPC_MCP_TOKEN;
    if (!url || !token) {
      throw new HttpException('TPC MCP proxy not configured', 500);
    }

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000),
      });
    } catch {
      throw new HttpException('TPC MCP upstream unavailable', 504);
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
