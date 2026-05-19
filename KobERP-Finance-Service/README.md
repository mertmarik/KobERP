# KobERP Finance Service

A comprehensive Spring Boot-based finance microservice with Auth0 authentication, managing sales (revenue) and document analyses (expenses).

## Features

- **Auth0 Authentication**: OAuth2/JWT-based security
- **Financial Dashboard**: Comprehensive real-time analytics with sales and expense tracking
- **Revenue Analytics**: Total revenue, profit calculations from sales data
- **Expense Analytics**: Expense distribution by category, monthly trends
- **Performance Metrics**: Growth rate, profit/loss status
- **RESTful API**: Read-only dashboard endpoints
- **OpenAPI/Swagger**: Interactive API documentation
- **PostgreSQL Database**: Robust data persistence

## Technology Stack

- **Java 17**
- **Spring Boot 3.2.1**
- **Spring Security with OAuth2**
- **Spring Data JPA**
- **PostgreSQL**
- **Auth0**
- **SpringDoc OpenAPI 3.0**
- **Lombok**
- **Maven**

## Prerequisites

- Java 17 or higher
- Maven 3.6+
- PostgreSQL 12+
- Auth0 account (for authentication)

## Configuration

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE koberp_finance;
```

### 2. Auth0 Setup

1. Create an Auth0 account at [auth0.com](https://auth0.com)
2. Create a new API in Auth0 Dashboard
3. Define the following permissions:
   - `read:dashboard`

### 3. Application Configuration

Update `src/main/resources/application.properties`:

```properties
# Database Configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/koberp_finance
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD

# Auth0 Configuration
auth0.audience=YOUR_AUTH0_AUDIENCE
auth0.domain=YOUR_AUTH0_DOMAIN
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://YOUR_AUTH0_DOMAIN/
```

## Building the Project

```bash
mvn clean install
```

## Running the Application

```bash
mvn spring-boot:run
```

The application will start on `http://localhost:8080`

## API Documentation

Once the application is running, access:

- **Swagger UI**: http://localhost:8080/api/swagger-ui.html
- **OpenAPI JSON**: http://localhost:8080/api/v3/api-docs

## API Endpoints

### Dashboard Analytics

- `GET /api/dashboard/summary` - Get dashboard summary (revenue, expenses, net profit)
- `GET /api/dashboard/income-expense-chart` - Get income vs expenses chart (last 6 months)
- `GET /api/dashboard/expense-categories` - Get expense distribution by category
- `GET /api/dashboard/performance` - Get performance metrics

> **Note**: All financial data is read-only. Sales and expense data are managed by other microservices and consumed here for dashboard analytics only.

## Database Schema

### Sales Table

| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary key |
| stock_id | BIGINT | Stock identifier |
| sale_price | DECIMAL(10,2) | Sale price |
| profit | DECIMAL(10,2) | Profit amount |
| last_sale_date | DATE | Last sale date |
| sale_quantity | INTEGER | Quantity sold |
| document_uploaded | BOOLEAN | Document upload status |
| customer_name | VARCHAR(255) | Customer name |
| customer_phone | VARCHAR(255) | Customer phone |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Update timestamp |

> **Note**: This table is used for revenue tracking in the dashboard. Data is managed by other microservices.

### Document Analyses Table

| Column | Type | Description |
|--------|------|-------------|
| id | BIGINT | Primary key |
| user_id | VARCHAR(255) | User identifier |
| user_email | VARCHAR(255) | User email |
| tarih | TIMESTAMP | Document date |
| firma | VARCHAR(255) | Company name |
| ucret | DECIMAL(10,2) | Amount (expense) |
| para_birimi | VARCHAR(10) | Currency |
| vergi_miktari | DECIMAL(10,2) | Tax amount |
| raw_response | TEXT | Raw response data |
| file_name | VARCHAR(255) | File name |
| file_url | VARCHAR(500) | File URL |
| status | VARCHAR(50) | Processing status |
| error_message | TEXT | Error message |
| model_used | VARCHAR(50) | AI model used |
| processing_time_ms | BIGINT | Processing time |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Update timestamp |
| category | VARCHAR(100) | Expense category |

> **Note**: This table is used for expense tracking in the dashboard. Data is managed by other microservices.

## Authentication

All API endpoints (except Swagger docs) require authentication via Auth0 JWT tokens.

### Getting a Token

1. Use Auth0 authentication flow to obtain an access token
2. Include the token in the Authorization header:

```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Testing with Swagger

1. Click the "Authorize" button in Swagger UI
2. Enter your JWT token
3. Test the endpoints

## Project Structure

```
src/main/java/com/koberp/finance/
├── config/
│   ├── OpenAPIConfig.java
│   ├── SecurityConfig.java
│   └── AudienceValidator.java
├── controller/
│   └── DashboardController.java
├── dto/
│   ├── DashboardSummaryDTO.java
│   ├── IncomeExpenseChartDTO.java
│   ├── ExpenseCategoryDTO.java
│   └── PerformanceDTO.java
├── entity/
│   ├── Sales.java
│   └── DocumentAnalyses.java
├── repository/
│   ├── SalesRepository.java
│   └── DocumentAnalysesRepository.java
├── service/
│   └── DashboardService.java
├── exception/
│   ├── GlobalExceptionHandler.java
│   └── ErrorResponse.java
└── FinanceServiceApplication.java
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

Apache License 2.0

## Support

For support, email support@koberp.com
