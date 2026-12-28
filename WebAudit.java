import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executors;

/** Local JDK HTTP adapter. Run with java WebAudit.java. */
public class WebAudit {
    static final class Demo implements AuditCore.Exchange {
        private final Headers headers = new Headers();
        private final List<Boolean> results = new ArrayList<>();

        public void set(String name, String value) { headers.set(name, value); }
        public String get(String name) { return headers.getFirst(name); }
        public void record(boolean present) { results.add(present); }
    }

    static String report() {
        Demo baseline = new Demo();
        Demo improved = new Demo();
        AuditCore.compare(baseline, improved);
        return "[" + baseline.results + "," + improved.results + "]";
    }

    static void send(HttpExchange exchange, int status, String type, String body)
            throws java.io.IOException {
        Headers h = exchange.getResponseHeaders();
        h.set("Content-Type", type + "; charset=utf-8");
        h.set("Cache-Control", "no-store");
        h.set("X-Content-Type-Options", "nosniff");
        h.set("Referrer-Policy", "no-referrer");
        h.set("X-Frame-Options", "DENY");
        h.set("Content-Security-Policy", "default-src 'none'; script-src 'self'; "
                + "style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.sendResponseHeaders(status, bytes.length);
        try (var stream = exchange.getResponseBody()) { stream.write(bytes); }
    }

    static void handle(HttpExchange e) throws java.io.IOException {
        if (!"GET".equals(e.getRequestMethod())) {
            send(e, 405, "text/plain", "Use GET");
            return;
        }
        switch (e.getRequestURI().getPath()) {
            case "/" -> send(e, 200, "text/html", Files.readString(Path.of("web/index.html")));
            case "/app.js" -> send(e, 200, "text/javascript", Files.readString(Path.of("web/app.js")));
            case "/api/audit" -> send(e, 200, "application/json",
                "{\"checkedAt\":\"" + Instant.now() + "\",\"report\":" + report() + "}");
            case "/report.json" -> send(e, 200, "application/json", report());
            default -> send(e, 404, "text/plain", "Not found");
        }
    }

    public static void main(String[] args) throws Exception {
        if (args.length == 1 && args[0].equals("--test")) {
            System.out.println(report());
            return;
        }
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8080), 0);
        server.setExecutor(Executors.newFixedThreadPool(4));
        server.createContext("/", WebAudit::handle);
        server.start();
        System.out.println("Open http://127.0.0.1:8080/   |   Ctrl+C to stop");
    }
}

/** Shared Java code for the hosted and local backends. No user-supplied targets. */
final class AuditCore {
    interface Exchange {
        void set(String name, String value);
        String get(String name);
        void record(boolean present);
    }

    static void compare(Exchange baseline, Exchange improved) {
        prepare(baseline, false);
        prepare(improved, true);
        inspect(baseline);
        inspect(improved);
    }

    static void prepare(Exchange response, boolean improved) {
        response.set("X-Content-Type-Options", "nosniff");
        if (improved) {
            response.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
            response.set("X-Frame-Options", "DENY");
            response.set("Referrer-Policy", "no-referrer");
            response.set("Set-Cookie", "demo=example; HttpOnly; SameSite=Lax; Secure");
        } else {
            response.set("Set-Cookie", "demo=example; HttpOnly; SameSite=Lax");
        }
    }

    static boolean present(String value) {
        return value != null && !value.isBlank();
    }

    static boolean hasFlag(String cookie, String name) {
        if (cookie == null) return false;
        // Skip the name/value pair and compare only whole attribute names.
        String[] fields = cookie.split(";");
        for (int i = 1; i < fields.length; i++) {
            String field = fields[i];
            int eq = field.indexOf("=");
            if (eq >= 0) field = field.substring(0, eq);
            if (field.trim().equalsIgnoreCase(name)) return true;
        }
        return false;
    }

    static void inspect(Exchange response) {
        response.record(present(response.get("Content-Security-Policy")));
        response.record(present(response.get("X-Content-Type-Options")));
        response.record(present(response.get("X-Frame-Options")));
        response.record(present(response.get("Referrer-Policy")));
        String cookie = response.get("Set-Cookie");
        response.record(hasFlag(cookie, "HttpOnly"));
        response.record(hasFlag(cookie, "SameSite"));
        response.record(hasFlag(cookie, "Secure"));
    }
}
