import { TranslationObject, provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import en from './en.json';
import fr from './fr.json';

const messages: Record<string, TranslationObject> = { en, fr };

export const i18nProviders = [
  provideTranslateService({
    fallbackLang: 'en',
    lang: 'en',
    loader: provideTranslateLoader(() => ({ getTranslation: (lang: string) => of(messages[lang]) })),
  }),
];
