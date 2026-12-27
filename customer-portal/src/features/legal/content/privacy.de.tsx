import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function PrivacyDe() {
  return (
    <>
      <p>
        <strong>
          Beispieltext der GatoJS-Beispiel-App. Die Firma Brightline Ltd. gibt
          es nicht. Verwenden Sie diesen Text nicht in einer echten App.
        </strong>
      </p>

      <h2>1. Verantwortlicher</h2>
      <p>
        Verantwortlich für Ihre Daten in {project.name} ist Brightline Ltd.,
        Musterstraße 1, Musterstadt. Schreiben Sie an privacy@example.com.
      </p>

      <h2>2. Was wir speichern</h2>
      <p>
        Ihren Namen, Ihre E-Mail-Adresse, einen Hash Ihres Passworts, Ihre
        Organisationen und die Zeitpunkte Ihrer Anmeldungen.
      </p>

      <h2>3. Wer die Daten sonst sieht</h2>
      <p>Niemand. Das Beispiel läuft auf Ihrem eigenen Computer.</p>

      <h2>4. Wie lange</h2>
      <p>Bis Sie die lokale Datenbank löschen.</p>

      <h2>5. Cookies</h2>
      <p>
        Die App braucht die better-auth-Cookies für Ihre Anmeldung, NEXT_LOCALE
        für die Sprache und cookie_consent für Ihre Cookie-Auswahl. Die
        Kategorie „Analyse“ gibt es nur, um das Cookie-Banner zu zeigen: Das
        Beispiel setzt keine Analyse-Cookies.
      </p>
    </>
  );
}
