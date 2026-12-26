import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function TermsPl() {
  return (
    <>
      <p>
        <strong>
          Przykładowy tekst w aplikacji demonstracyjnej GatoJS. Firma Acme Ltd.
          nie istnieje. Nie używaj tego tekstu w prawdziwej aplikacji.
        </strong>
      </p>

      <h2>1. Usługa</h2>
      <p>
        {project.name} prowadzi Acme Ltd., ul. Przykładowa 1, Przykładowo. Pisz
        na adres legal@example.com.
      </p>

      <h2>2. Twoje konto</h2>
      <p>
        Konto zakładasz przez rejestrację albo przez przyjęcie zaproszenia. Nie
        podawaj nikomu hasła.
      </p>

      <h2>3. Czego nie wolno</h2>
      <p>
        Nie łam prawa przy korzystaniu z usługi i nie próbuj otwierać danych
        innych organizacji.
      </p>

      <h2>4. Cena</h2>
      <p>Ten przykład jest bezpłatny.</p>

      <h2>5. Zmiany</h2>
      <p>
        O nowej wersji regulaminu informujemy 14 dni przed jej wejściem w życie.
      </p>
    </>
  );
}
