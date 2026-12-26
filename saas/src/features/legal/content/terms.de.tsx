import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function TermsDe() {
  return (
    <>
      <p>
        <strong>
          Beispieltext der GatoJS-Beispiel-App. Die Firma Acme Ltd. gibt es
          nicht. Verwenden Sie diesen Text nicht in einer echten App.
        </strong>
      </p>

      <h2>1. Der Dienst</h2>
      <p>
        {project.name} wird von Acme Ltd., Musterstraße 1, Musterstadt,
        betrieben. Schreiben Sie an legal@example.com.
      </p>

      <h2>2. Ihr Konto</h2>
      <p>
        Sie erstellen ein Konto, indem Sie sich registrieren oder eine Einladung
        annehmen. Geben Sie Ihr Passwort nicht weiter.
      </p>

      <h2>3. Was nicht erlaubt ist</h2>
      <p>
        Verstoßen Sie mit dem Dienst nicht gegen Gesetze und versuchen Sie
        nicht, Daten anderer Organisationen zu öffnen.
      </p>

      <h2>4. Preis</h2>
      <p>Dieses Beispiel ist kostenlos.</p>

      <h2>5. Änderungen</h2>
      <p>
        Wir informieren Sie 14 Tage, bevor eine neue Fassung dieser Bedingungen
        gilt.
      </p>
    </>
  );
}
