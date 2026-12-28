# Web Security Audit in Java

Compare two responses from a temporary local Java web server. The program starts the server, reads both responses, prints a report, then stops automatically. No external website, database, or third-party package is needed.

## Run on Windows

1. Right-click the ZIP and choose **Extract All**.
2. Open the folder containing WebAudit.java. Click the File Explorer address bar, type powershell and press Enter.
3. Run these commands.

```powershell
java -version
java WebAudit.java
```

Use a full JDK 17 or newer. Tested on OpenJDK 21. If Windows cannot find Java, install a JDK with the PATH option enabled and reopen PowerShell. If Java cannot find the source file, run `dir` and check that WebAudit.java appears.

## Read the results

Compare your report with sample-output.txt. The baseline includes X-Content-Type-Options, HttpOnly and SameSite (3/7). The improved response adds four settings (7/7).

| Setting | Demo value or purpose |
| --- | --- |
| Content-Security-Policy | Limits resource origins and framing |
| X-Content-Type-Options | nosniff |
| X-Frame-Options | DENY |
| Referrer-Policy | no-referrer |
| HttpOnly | Restricts script access to the cookie |
| SameSite | Lax |
| Secure | Marks the cookie for secure transport |

The counts indicate presence only. They do not verify policy values, browser enforcement, or overall website security. Both demo pages use local HTTP. The Secure example demonstrates the attribute in a response without testing HTTPS.

## Try a change

In WebAudit.java, temporarily comment out the line that sets Referrer-Policy by adding // at the start. Save and rerun. The improved count should drop to 6/7. Restore the line and run again.

## Publish on GitHub

Upload the extracted source file, README.md, .gitignore and sample-output.txt to your repository root so visitors can read the code and instructions.
