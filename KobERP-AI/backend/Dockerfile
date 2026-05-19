FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Copy requirements first for better caching
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY ./app ./app

# Set Python path to include app directory
ENV PYTHONPATH=/app/app

# Expose port
EXPOSE 8004

# Health check removed (no /health endpoint anymore)

# Run the application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8004", "--app-dir", "/app/app"]
