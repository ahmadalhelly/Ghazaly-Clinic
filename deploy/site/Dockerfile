FROM python:3.13-alpine3.24 AS build
WORKDIR /src
COPY --from=prototype . prototype/
COPY write_csp.py .
RUN python3 -I prototype/build.py \
 && python3 -I write_csp.py prototype/dist/ghazaly.html > csp.conf

FROM nginxinc/nginx-unprivileged:1.31.7-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /src/csp.conf /etc/nginx/csp.conf
COPY --from=build /src/prototype/dist/ghazaly.html /usr/share/nginx/html/index.html
EXPOSE 8080
