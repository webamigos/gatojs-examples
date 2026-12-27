import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function PrivacyEn() {
  return (
    <>
      <p>
        <strong>
          Sample text for the GatoJS example app. Brightline Ltd. does not
          exist. Do not use this text in a real app.
        </strong>
      </p>

      <h2>1. Who is responsible</h2>
      <p>
        Brightline Ltd., 1 Sample Street, Sample City, is the controller of your
        data in {project.name}. Write to privacy@example.com.
      </p>

      <h2>2. What we store</h2>
      <p>
        Your name, your e-mail address, a hash of your password, your
        organizations and the times when you signed in.
      </p>

      <h2>3. Who else sees it</h2>
      <p>Nobody. The example runs on your own computer.</p>

      <h2>4. How long</h2>
      <p>Until you delete the local database.</p>

      <h2>5. Cookies</h2>
      <p>
        The app needs the better-auth cookies to keep you signed in, NEXT_LOCALE
        for the language and cookie_consent for your cookie choice. The
        “analytics” category is here only to show the cookie banner: the example
        sets no analytics cookie.
      </p>
    </>
  );
}
