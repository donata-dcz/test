import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig } from '@angular/core';
import { i18nProviders } from './i18n';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(), i18nProviders],
};
