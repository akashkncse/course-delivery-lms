export const dynamic = "force-static";

export function GET() {
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Course Delivery API</title>
  <link rel="stylesheet" href="/docs/swagger-ui.css">
</head>
<body>
  <div id="swagger"></div>
  <script src="/docs/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: "/openapi.json", dom_id: "#swagger", deepLinking: true,
      filter: true, docExpansion: "none", validatorUrl: null
    })
  </script>
</body>
</html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
