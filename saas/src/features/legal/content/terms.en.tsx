import { project } from "@/shared/config/project";

export const updatedAt = "2026-12-26";

export default function TermsEn() {
  return (
    <>
      <p>
        <strong>
          Sample text for the GatoJS example app. Acme Ltd. does not exist. Do
          not use this text in a real app.
        </strong>
      </p>

      <h2>1. The service</h2>
      <p>
        Acme Ltd., 1 Sample Street, Sample City, runs {project.name}. Write to
        legal@example.com.
      </p>

      <h2>2. Your account</h2>
      <p>
        You create an account by signing up or by accepting an invitation. Keep
        your password to yourself.
      </p>

      <h2>3. What you must not do</h2>
      <p>
        Do not break the law with the service and do not try to open the data of
        other organizations.
      </p>

      <h2>4. Price</h2>
      <p>This example is free.</p>

      <h2>5. Changes</h2>
      <p>
        We tell you about a new version of these terms 14 days before it starts.
      </p>
    </>
  );
}
