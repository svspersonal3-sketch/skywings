/**
 * GOOGLE APPS SCRIPT - SKYWINGS BOOKING SYSTEM
 * 
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet
 * 2. Go to Extensions > Apps Script
 * 3. Delete the default code and paste this entire script
 * 4. Click Deploy > New deployment
 * 5. Select type: Web app
 * 6. Execute as: Me
 * 7. Who has access: Anyone
 * 8. Click Deploy and copy the Web App URL
 * 9. Paste the URL in backend.js where it says: YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL
 * 
 * This script will automatically create the necessary sheets and save booking data
 */

// Main function to handle POST requests from the website
function doPost(e) {
  try {
    const booking = JSON.parse(e.postData.contents);
    
    // Get or create the Bookings sheet
    const sheet = getOrCreateSheet('Bookings');
    
    // If this is the first booking, add headers
    if (sheet.getLastRow() === 0) {
      const headers = [
        'Booking ID',
        'Booking Date',
        'First Name',
        'Last Name',
        'Email',
        'Phone',
        'City',
        'State',
        'Package',
        'Package Name',
        'Travel Date',
        'Travelers',
        'Add-ons',
        'Base Price',
        'Add-ons Price',
        'Total Price',
        'Status',
        'Special Requests'
      ];
      sheet.appendRow(headers);
      
      // Format header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#0066CC');
      headerRange.setFontColor('#FFFFFF');
    }
    
    // Add the booking data
    const row = [
      booking.id,
      new Date(booking.bookingDate),
      booking.firstName,
      booking.lastName,
      booking.email,
      booking.phone,
      booking.city,
      booking.state,
      booking.package,
      booking.packageName,
      new Date(booking.travelDate),
      booking.travelers,
      booking.addons.join(', '),
      booking.basePrice,
      booking.addonsPrice,
      booking.totalPrice,
      booking.status,
      booking.specialRequests || ''
    ];
    
    sheet.appendRow(row);
    
    // Auto-resize columns for better readability
    sheet.autoResizeColumns(1, sheet.getLastColumn());
    
    // Send email notification (optional)
    sendEmailNotification(booking);
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      bookingId: booking.id
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    Logger.log('Error: ' + error.toString());
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle GET requests (optional - for fetching bookings)
function doGet(e) {
  const sheet = getOrCreateSheet('Bookings');
  const data = sheet.getDataRange().getValues();
  
  // Convert to JSON
  const headers = data[0];
  const bookings = [];
  
  for (let i = 1; i < data.length; i++) {
    const booking = {};
    for (let j = 0; j < headers.length; j++) {
      booking[headers[j]] = data[i][j];
    }
    bookings.push(booking);
  }
  
  return ContentService.createTextOutput(JSON.stringify(bookings))
    .setMimeType(ContentService.MimeType.JSON);
}

// Get or create a sheet by name
function getOrCreateSheet(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  
  return sheet;
}

// Send email notification for new bookings
function sendEmailNotification(booking) {
  // Update this with your email
  const adminEmail = 'YOUR_EMAIL@gmail.com';
  
  const subject = `New Booking: ${booking.id} - ${booking.packageName}`;
  
  const body = `
    New booking received!
    
    Booking ID: ${booking.id}
    Customer: ${booking.firstName} ${booking.lastName}
    Email: ${booking.email}
    Phone: ${booking.phone}
    
    Package: ${booking.packageName}
    Travel Date: ${new Date(booking.travelDate).toLocaleDateString()}
    Travelers: ${booking.travelers}
    
    Total Amount: ₹${booking.totalPrice.toLocaleString('en-IN')}
    
    Status: ${booking.status}
    
    View all bookings in your Google Sheet:
    ${SpreadsheetApp.getActiveSpreadsheet().getUrl()}
  `;
  
  try {
    MailApp.sendEmail(adminEmail, subject, body);
  } catch (error) {
    Logger.log('Email notification failed: ' + error.toString());
  }
}

// Optional: Function to create a summary dashboard
function createDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let dashboard = ss.getSheetByName('Dashboard');
  
  if (!dashboard) {
    dashboard = ss.insertSheet('Dashboard', 0);
  }
  
  dashboard.clear();
  
  const bookingsSheet = getOrCreateSheet('Bookings');
  const data = bookingsSheet.getDataRange().getValues();
  
  if (data.length <= 1) {
    dashboard.getRange('A1').setValue('No bookings yet');
    return;
  }
  
  // Calculate statistics
  let totalBookings = data.length - 1;
  let totalRevenue = 0;
  let confirmedBookings = 0;
  let pendingBookings = 0;
  
  const packageCounts = {};
  
  for (let i = 1; i < data.length; i++) {
    totalRevenue += data[i][15]; // Total Price column
    
    if (data[i][16] === 'confirmed') {
      confirmedBookings++;
    } else if (data[i][16] === 'pending') {
      pendingBookings++;
    }
    
    const packageName = data[i][9];
    packageCounts[packageName] = (packageCounts[packageName] || 0) + 1;
  }
  
  // Write dashboard
  dashboard.getRange('A1').setValue('SKYWINGS BOOKING DASHBOARD').setFontSize(16).setFontWeight('bold');
  dashboard.getRange('A3').setValue('Total Bookings:');
  dashboard.getRange('B3').setValue(totalBookings);
  dashboard.getRange('A4').setValue('Total Revenue:');
  dashboard.getRange('B4').setValue('₹' + totalRevenue.toLocaleString('en-IN'));
  dashboard.getRange('A5').setValue('Confirmed:');
  dashboard.getRange('B5').setValue(confirmedBookings);
  dashboard.getRange('A6').setValue('Pending:');
  dashboard.getRange('B6').setValue(pendingBookings);
  
  dashboard.getRange('A8').setValue('Package Breakdown:').setFontWeight('bold');
  let row = 9;
  for (const [pkg, count] of Object.entries(packageCounts)) {
    dashboard.getRange(row, 1).setValue(pkg);
    dashboard.getRange(row, 2).setValue(count);
    row++;
  }
  
  dashboard.autoResizeColumns(1, 2);
}

// Run this function manually after deployment to test
function testScript() {
  const testBooking = {
    id: 'TEST001',
    bookingDate: new Date().toISOString(),
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    phone: '+91 9999999999',
    city: 'Mumbai',
    state: 'Maharashtra',
    package: 'goa',
    packageName: 'Goa Beach Paradise',
    travelDate: new Date(Date.now() + 30*24*60*60*1000).toISOString(),
    travelers: 2,
    addons: ['insurance'],
    basePrice: 12499,
    addonsPrice: 999,
    totalPrice: 25997,
    status: 'pending',
    specialRequests: 'Test booking'
  };
  
  const e = {
    postData: {
      contents: JSON.stringify(testBooking)
    }
  };
  
  const result = doPost(e);
  Logger.log(result.getContent());
  
  // Create dashboard
  createDashboard();
}
