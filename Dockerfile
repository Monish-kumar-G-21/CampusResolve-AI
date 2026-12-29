FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src/main src/main
COPY docs docs
RUN mvn -B -ntp package
FROM eclipse-temurin:21-jre
COPY --from=build /build/target/campus-1.0.0.jar /campus.jar
USER 10001
ENTRYPOINT ["java","-jar","/campus.jar"]
