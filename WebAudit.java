import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class WebAudit {
    // The OS assigns an unused port on the local machine.
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            boolean improved = exchange.getRequestURI().getPath().equals("/improved");
            var headers = exchange.getResponseHeaders();
            headers.set("Content-Type", "text/plain; charset=utf-8");
            headers.set("X-Content-Type-Options", "nosniff");
            if (improved) {
                headers.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
                headers.set("X-Frame-Options", "DENY");
                headers.set("Referrer-Policy", "no-referrer");
            }
            headers.set("Set-Cookie", "demo=example; HttpOnly; SameSite=Lax" +
                        (improved ? "; Secure" : ""));
            byte[] body = "Local Java demo".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            try (var out = exchange.getResponseBody()) {
                out.write(body);
            }
        });
        server.start();
        try {
            inspect(server.getAddress().getPort(), "/baseline");
            inspect(server.getAddress().getPort(), "/improved");
            System.out.println("\nPresence checks only. Local HTTP does not demonstrate HTTPS.");
        } finally {
            server.stop(0);
        }
    }

    private static void inspect(int port, String path) throws Exception {
        URL url = URI.create("http://127.0.0.1:" + port + path).toURL();
        var connection = (HttpURLConnection) url.openConnection(Proxy.NO_PROXY);
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(5000);
        connection.setReadTimeout(5000);
        try {
            if (connection.getResponseCode() != 200) {
                throw new java.io.IOException("Unexpected demo response");
            }
            Map<String, Boolean> checks = new LinkedHashMap<>();
            for (String name : List.of("Content-Security-Policy", "X-Content-Type-Options",
                                       "X-Frame-Options", "Referrer-Policy")) {
                String value = connection.getHeaderField(name);
                checks.put(name, value != null && !value.isBlank());
            }
            // The bundled server sends one demo cookie. Skip its name and value.
            String cookie = connection.getHeaderField("Set-Cookie");
            Set<String> attributes = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
            if (cookie != null) {
                String[] parts = cookie.split(";");
                for (int i = 1; i < parts.length; i++) {
                    attributes.add(parts[i].trim().split("=", 2)[0]);
                }
            }
            for (String flag : List.of("HttpOnly", "SameSite", "Secure")) {
                checks.put("Cookie " + flag, attributes.contains(flag));
            }
            long present = checks.values().stream().filter(Boolean::booleanValue).count();
            System.out.printf("%n%s - %d/%d present%n", path, present, checks.size());
            checks.forEach((key, found) ->
                System.out.printf("  %-8s %s%n", found ? "Present" : "Missing", key));
        } finally {
            connection.disconnect();
        }
    }
}
