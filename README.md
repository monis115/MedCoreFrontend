# MedCore · User interface

MedCore brings patient registration, doctor records, charge setup and billing into one hospital management application.

[Companion backend](https://github.com/monis115/MedCoreBackend) · [Build scripts](package.json)

## Patient registration and billing walkthrough

See how hospital setup and patient registration lead to an itemised bill. These illustrations use fictional data and show the workflow without running the application.

![Set up the hospital → Register a patient → Review itemised charges](docs/demo/preview.gif)

[Download the 15-second video](docs/demo/walkthrough.mp4)

[1. Set up the hospital](docs/demo/step-1.png) · [2. Register a patient](docs/demo/step-2.png) · [3. Review itemised charges](docs/demo/step-3.png)

## Local Docker sandbox

Run from the repository root with Docker Compose v2. This is a disposable development configuration. Use fictional records only.

```sh
docker compose -f compose.local.yaml up --build
```

Start the matching backend first. Open http://localhost:4200 after Angular finishes compiling. Run only one frontend at a time. The development server uses the browser on the Docker host. This runs the web client only.

Stop with `docker compose -f compose.local.yaml down -v` to discard sandbox data.

## How the application fits together

```mermaid
flowchart TD
  UI["Angular 21 in a browser or Electron"] -->|HTTP| API["Spring Boot 3.2.2 on Java 17"]
  API --> S["Patient and billing services"]
  S --> J["Spring Data JPA"]
  J --> DB[("H2")]
```

## Run locally

Use Node.js 22.12 or a compatible later 22.x release and npm. Start the companion API first. Check the API base URL in the client configuration and confirm it points to a local instance on port 8081. Keep live accounts and data out of development builds.

```sh
npm install
npm start
```

Open http://localhost:4200. If requests fail, check the destination in the browser Network panel and confirm the backend permits the local origin.

| Command | Purpose |
| --- | --- |
| `npm run build` | Compile the web application |
| `npm test` | Run the Angular test suite |
| `npm run electron:dev` | Build and start the desktop client |\n| `npm run electron:build` | Package the desktop application |

## Demo walkthrough

1. Complete local setup and create a fictional doctor and a sample charge.\n2. Register a fictional patient and verify that the record appears in the patient list.\n3. Open billing, select the sample charge and compare the total with the configured amount.

Capture only the application window. Exclude credentials, personal records, real documents and browser notifications.
