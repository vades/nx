import { InjectionToken } from '@angular/core';

export type WebConfig = {
  production: boolean;
  appName: string;
};

export const WEB_CONFIG = new InjectionToken<WebConfig>('WEB_CONFIG');
