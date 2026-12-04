# Store Management System – Frontend

## Project Overview

The Store Management System is a web-based application designed to simplify and manage day-to-day operations in a retail store or supermarket.

It provides a centralized interface for managing products, organizing categories, monitoring inventory, processing customer purchases, generating sales invoices, and tracking daily sales and profits.

The application provides a dashboard where store staff can view important business information, manage available stock, and process sales through a simple checkout interface.

This repository contains the frontend application, which communicates with the Spring Boot backend through REST APIs.

## Business Functionality

The application supports the following store operations:

### 1. Dashboard

The dashboard provides an overview of the store's current business activity.

- Displays the total number of product types.
- Shows the total quantity of stock available.
- Calculates the total inventory value based on buying cost.
- Displays the number of invoices generated today.
- Shows today's total sales and profit.
- Highlights products with low stock.
- Displays recently generated invoices and overall sales information.

### 2. Product Management

Allows store staff to manage the products available in the store.

- Add new products with product name, pack size and description.
- Assign products to specific categories.
- Set product buying cost and selling price.
- Maintain available stock quantities.
- Upload product images.
- Edit existing product information.
- Delete products from inventory.
- Search products by name, pack size or category.
- Filter products based on categories.
- View product-wise profit per unit.

### 3. Category Management

Organizes store products into different categories for easier management.

- View available product categories.
- Display category descriptions.
- View the number of products in each category.
- Select a category to view its associated products.

Examples include personal care, groceries, beverages, snacks and household products.

### 4. Inventory Management

Helps store staff monitor and maintain available stock.

- View current stock quantities.
- Identify products with low stock.
- Add newly received stock to existing products.
- Update inventory quantities.
- Track stock changes when sales are completed.

### 5. Sales and Checkout

Provides a checkout interface for processing customer purchases.

- Search products by name or pack size.
- Select products and specify purchase quantities.
- Add multiple products to a shopping cart.
- Modify quantities or remove products before checkout.
- Calculate item-wise subtotals and the final bill.
- Automatically apply configured Buy X Get Y Free offers.
- Complete the sale and generate an invoice.

### 6. Sales Invoices

Maintains a record of completed sales transactions.

- View generated invoices.
- Display invoice number and transaction date.
- View cashier information.
- Display purchased products and quantities.
- View total sale amount and profit.
- View and print completed invoices.

### 7. User Login

Provides a login interface for store staff.

- Sign in using configured username and password.
- Maintain a session during application usage.
- Sign out when the work is completed.

## Technology Stack

- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- REST API Integration

## Application Workflow

1. The cashier logs into the application.
2. The dashboard displays inventory and sales information.
3. Products and categories are managed through their respective sections.
4. The cashier searches for products during checkout.
5. Selected products are added to the shopping cart.
6. The system calculates the bill and applicable promotional offers.
7. The cashier completes the sale.
8. The backend processes the transaction and updates inventory.
9. An invoice is generated and stored.
10. Sales and profit information is reflected on the dashboard.

## Backend Integration

The frontend communicates with the Spring Boot backend using REST APIs to retrieve and update product, category, authentication and sales information.

**Backend Repository:**  
https://github.com/Vidhya-rani/store-management-system

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Spring Boot backend application

### Clone the Repository

```bash
git clone https://github.com/Vidhya-rani/store-management-ui.git
cd store-management-ui
```

### Install Dependencies

```bash
npm install
```

### Run the Application

```bash
npm run dev
```

Open the local development URL displayed in the terminal.

### Build for Production

```bash
npm run build
```

## Related Repository

**Backend – Spring Boot:**  
https://github.com/Vidhya-rani/store-management-system
