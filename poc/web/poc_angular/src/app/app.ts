import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

type Catalogue = { actions: string[]; reactions: string[] };

@Component({
  selector: 'app-root',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './app.html',
})
export class App {
  private translate = inject(TranslateService);
  // The list of Actions and REActions comes from the "server", not from the code.
  catalogue = signal<Catalogue | null>(null);
  action = '';
  reaction = '';
  lang = 'en';

  constructor() {
    inject(HttpClient)
      .get<Catalogue>('/about.json')
      .subscribe((c) => this.catalogue.set(c));
  }

  changeLanguage() {
    this.translate.use(this.lang);
    document.documentElement.lang = this.lang;
  }

  name(id: string) {
    return 'names.' + id;
  }
}
