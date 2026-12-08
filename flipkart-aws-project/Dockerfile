# Flipkart backend — multi-stage Dockerfile (Maven + Java 17)
# Stage 1 builds the jar; Stage 2 runs it on a slim JRE image.
# The app listens on $PORT (default 8080) and exposes GET /health,
# which returns 200 only when it can reach the database.

# ---- Stage 1: build ----
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
# Download dependencies first so they are cached unless pom.xml changes.
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B -DskipTests package

# ---- Stage 2: run ----
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# The app reads SPRING_DATASOURCE_URL / SPRING_DATASOURCE_USERNAME /
# SPRING_DATASOURCE_PASSWORD (or DB_URL / DB_USERNAME / DB_PASSWORD)
# from the environment. Never bake a database password into this image.
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java -jar app.jar"]
