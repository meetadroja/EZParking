🚗 EZParking – Smart Parking Management System

EZParking is a web-based Smart Parking Management System designed to simplify parking space management and online parking reservations. It allows users to find available parking spaces, book parking slots, and manage their bookings through an easy-to-use interface.

The system also provides administrative functionality to manage parking locations, parking slots, and user bookings.

✨ Features
👤 User Features
User registration and login.
Secure user authentication.
View available parking slots.
Book parking slots online.
View booking details.
Manage parking reservations.
Automatic booking expiration.
🔐 Admin Features
Admin authentication.
Manage parking locations.
Manage parking slots.
View user bookings.
Manage parking reservations.
Monitor parking availability.
⚙️ System Features
MongoDB database integration.
Automatic booking expiration using Cron Jobs.
REST API integration.
Responsive web interface.
Real-time server-side booking management.
🛠️ Technologies Used
Technology	Purpose
HTML5	Website structure
CSS3	Website styling
JavaScript	Frontend functionality
Node.js	Backend runtime
Express.js	Backend framework
MongoDB	Database
Mongoose	MongoDB object modeling
Nodemon	Development server
node-cron	Scheduled booking expiration


💻 Installation and Setup
1. Clone the Repository
bash
git clone https://github.com/meetadroja/EZParking.git

2. Open Project Directory
bash
cd EZParking

3. Install Dependencies
bash
npm install

4. Configure Environment Variables

Create a .env file in the root directory.

Add the following configuration:

env
PORT=5000
MONGO_URI=your_mongodb_connection_string


Replace your_mongodb_connection_string with your MongoDB connection string.

Never share your actual database credentials publicly.

5. Start the Development Server
bash
npm run dev


If everything is configured correctly, you should see:

text
Server running on port 5000
MongoDB connected

6. Open the Website

Open your browser and visit:

text
http://localhost:5000

🗄️ Database

EZParking uses MongoDB as its database.

MongoDB stores application data such as:

User information
Parking location details
Parking slot information
Booking and reservation records
⏰ Automatic Booking Expiration

EZParking includes an automated booking expiration system.

A scheduled Cron Job runs every 5 minutes.
Expired bookings are automatically processed.
A startup expiration sweep checks expired bookings when the server starts.
🔒 Security
Environment variables are used for sensitive configuration.
Database credentials should not be committed to GitHub.
Authentication and authorization should be configured for protected routes.
🚀 Future Enhancements
Online payment gateway integration.
QR code-based parking entry.
Live parking slot availability.
Email and SMS notifications.
Google Maps integration.
Mobile application integration.
Advanced parking analytics and reports.
👨‍💻 Developer

Meet Adroja

GitHub: @meetadroja

Project Repository: EZParking

📄 License

This project is available for educational and development purposes. Add an appropriate open-source license if you intend to distribute it under specific reuse terms.

⭐ If you find this project useful, consider giving the repository a star!

Thank you for visiting EZParking! 🚗