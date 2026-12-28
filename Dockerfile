FROM node:22-alpine AS frontend

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html premium.html vite.config.js ./
COPY src ./src
RUN npm run build

FROM maven:3.9.9-eclipse-temurin-17 AS build

WORKDIR /app

COPY pom.xml ./
RUN mvn -B dependency:go-offline

COPY src ./src
COPY --from=frontend /app/dist ./src/main/resources/static
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre

WORKDIR /app

RUN mkdir -p /app/data \
    && chown -R 10001:10001 /app

COPY --from=build --chown=10001:10001 /app/target/payflow-api-1.0.0.jar /app/app.jar

ENV SERVER_PORT=8081
EXPOSE 8081
VOLUME ["/app/data"]

USER 10001:10001

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
