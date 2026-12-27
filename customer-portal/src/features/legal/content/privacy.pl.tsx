import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function PrivacyPl() {
  return (
    <>
      <p>
        <strong>
          Przykładowy tekst w aplikacji demonstracyjnej GatoJS. Firma Brightline
          Ltd. nie istnieje. Nie używaj tego tekstu w prawdziwej aplikacji.
        </strong>
      </p>

      <h2>1. Kto odpowiada za dane</h2>
      <p>
        Administratorem Twoich danych w {project.name} jest Brightline Ltd., ul.
        Przykładowa 1, Przykładowo. Pisz na adres privacy@example.com.
      </p>

      <h2>2. Co przechowujemy</h2>
      <p>
        Imię, adres e-mail, skrót hasła, Twoje organizacje i czas logowania.
      </p>

      <h2>3. Kto jeszcze je widzi</h2>
      <p>Nikt. Przykład działa na Twoim komputerze.</p>

      <h2>4. Jak długo</h2>
      <p>Do usunięcia lokalnej bazy danych.</p>

      <h2>5. Pliki cookie</h2>
      <p>
        Aplikacja potrzebuje plików cookie better-auth, żeby utrzymać
        zalogowanie, NEXT_LOCALE do zapamiętania języka i cookie_consent do
        zapamiętania Twojego wyboru. Kategoria „analityka” służy tylko do
        pokazania banera: przykład nie zapisuje żadnych analitycznych plików
        cookie.
      </p>
    </>
  );
}
