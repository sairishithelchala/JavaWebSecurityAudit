# Java Web Security Audit

[Open the interactive demo](https://java-web-audit-rishi.bolddoor128.chatgpt.site/)

Select **Run audit** to compare two built-in examples. Select **Changed** to see which four settings differ. Expand any row for an explanation. **Download CSV** exports all seven checks with the server timestamp.

| Setting | Baseline | Improved |
| --- | --- | --- |
| Content-Security-Policy | Missing | Present |
| X-Content-Type-Options | Present | Present |
| X-Frame-Options | Missing | Present |
| Referrer-Policy | Missing | Present |
| Cookie HttpOnly | Present | Present |
| Cookie SameSite | Present | Present |
| Cookie Secure | Missing | Present |

The counts measure presence only. Both examples use fixed, in-memory headers. They don't contact websites, transmit demo cookies, evaluate the strength of header values or verify HTTPS.

## Run locally on Windows

1. Extract the ZIP. Open the folder containing WebAudit.java and the web directory.
2. Type powershell in the File Explorer address bar and press Enter.
3. With JDK 21 installed, run the following command.

```powershell
java WebAudit.java
```

Open [the local dashboard](http://127.0.0.1:8080/) while the terminal stays open. Stop with Ctrl+C. No other packages are required for this version.

To print the report once, run `java WebAudit.java --test`. The dashboard gets a new report on every page load and each time you click Run audit.

## How it runs

- **Java code** in WebAudit.java defines AuditCore. It creates both sets of HTTP headers, checks the four header values for presence and parses the cookie attributes. WebAudit provides a local JDK HTTP server.
- **Hosted backend** uses an HTTP adapter on a Cloudflare Worker. The build compiles the Java code with javac and extracts the method bytecode and constants from AuditCore.class. A small interpreter in worker/bytecode.js runs those methods on each request. It supports only the instructions and string methods needed by this demo. There is no general JVM or third-party code execution service.
- **Browser** uses web/index.html and web/app.js to request the report, filter rows, show details and export CSV. There are no stored audit results.
- **API** provides GET /api/audit for a UTC timestamp and both boolean arrays in the order above. GET /report.json returns the two arrays for compatibility. Neither endpoint accepts a target URL.

## Optional build and tests

For the hosted bundle, use JDK 21, Node.js 22 or newer and Bash (Git Bash works on Windows). From the project root run:

```bash
bash scripts/build.sh
node scripts/validate-artifact.mjs
node scripts/test.mjs
node scripts/dev.mjs
```

The tests compare results with OpenJDK, exercise missing values and mixed-case cookie names, and verify the API. The development server listens on 127.0.0.1 port 5173 by default. Changes to the Java core may require extending the small interpreter. Rebuild and rerun the tests after changes.
