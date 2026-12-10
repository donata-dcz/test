import { Component } from '@angular/core';

interface Workflow {
  name: string;
  description: string;
  enabled: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <header>
      <h1>AREA - PoC Angular</h1>
    </header>

    <main>
      @for (w of workflows; track w.name) {
        <label class="card">
          <span class="text">
            <strong>{{ w.name }}</strong>
            <small>{{ w.description }}</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            [checked]="w.enabled"
            (change)="toggle(w)"
            [attr.aria-label]="w.name"
          />
        </label>
      }
    </main>
  `,
  styles: [
    `
      header {
        background: #1976d2;
        color: white;
        padding: 12px 16px;
      }
      h1 {
        margin: 0;
        font-size: 1.25rem;
      }
      main {
        padding: 8px;
      }
      .card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 16px;
        margin: 8px 0;
        border: 1px solid #ccc;
        border-radius: 8px;
      }
      .text {
        display: flex;
        flex-direction: column;
      }
      small {
        color: #555;
      }
    `,
  ],
})
export class App {
  // Données en dur : pas besoin de serveur pour la démo.
  workflows: Workflow[] = [
    { name: 'Mail reçu -> message Discord', description: 'Prévient sur Discord quand un mail important arrive', enabled: true },
    { name: 'Nouvelle issue GitHub -> tâche Notion', description: 'Crée une tâche pour chaque issue assignée à moi', enabled: true },
    { name: 'Fichier ajouté sur Drive -> notification', description: 'Envoie une notif quand un fichier est partagé', enabled: false },
    { name: 'Échéance proche -> rappel par mail', description: "Rappelle les deadlines 24h à l'avance", enabled: true },
  ];

  toggle(w: Workflow): void {
    w.enabled = !w.enabled;
  }
}
