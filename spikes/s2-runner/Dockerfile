FROM dart:stable

WORKDIR /app

# Copy dependency files and fetch packages for caching
COPY pubspec.yaml ./
RUN dart pub get

COPY . .

# In production this will take injected student code.
# For spike, we just run the pre-populated test.
CMD ["dart", "test", "--reporter=json"]
