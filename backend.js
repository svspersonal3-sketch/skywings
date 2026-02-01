// Backend.js - SkyWings Travel Agency Booking Management
// Uses localStorage for client-side storage and Google Sheets Web App for cloud backup

const GOOGLE_SHEETS_URL = 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL'; // Replace with your Apps Script URL

// Initialize sample data if empty
function initializeData() {
    if (!localStorage.getItem('bookings')) {
        const sampleBookings = [
            {
                id: 'BKG001',
                firstName: 'Rohan',
                lastName: 'Sharma',
                email: 'rohan.sharma@example.com',
                phone: '+91 98765 43210',
                city: 'Mumbai',
                state: 'Maharashtra',
                package: 'goa',
                packageName: 'Goa Beach Paradise',
                travelDate: '2026-03-15',
                travelers: 2,
                addons: ['insurance', 'guide'],
                basePrice: 12499,
                addonsPrice: 4499,
                totalPrice: 29497,
                bookingDate: '2026-02-01T10:30:00',
                status: 'confirmed'
            },
            {
                id: 'BKG002',
                firstName: 'Priya',
                lastName: 'Patel',
                email: 'priya.patel@example.com',
                phone: '+91 98123 45678',
                city: 'Ahmedabad',
                state: 'Gujarat',
                package: 'manali',
                packageName: 'Manali Adventure',
                travelDate: '2026-03-20',
                travelers: 4,
                addons: ['insurance'],
                basePrice: 15999,
                addonsPrice: 999,
                totalPrice: 64995,
                bookingDate: '2026-01-30T14:20:00',
                status: 'confirmed'
            },
            {
                id: 'BKG003',
                firstName: 'Amit',
                lastName: 'Kumar',
                email: 'amit.kumar@example.com',
                phone: '+91 99876 54321',
                city: 'Delhi',
                state: 'Delhi',
                package: 'bali',
                packageName: 'Bali Luxury Experience',
                travelDate: '2026-04-05',
                travelers: 2,
                addons: ['insurance', 'upgrade'],
                basePrice: 49999,
                addonsPrice: 5999,
                totalPrice: 105997,
                bookingDate: '2026-01-28T16:45:00',
                status: 'pending'
            },
            {
                id: 'BKG004',
                firstName: 'Meera',
                lastName: 'Singh',
                email: 'meera.singh@example.com',
                phone: '+91 97654 32109',
                city: 'Bengaluru',
                state: 'Karnataka',
                package: 'dubai',
                packageName: 'Dubai Premium Tour',
                travelDate: '2026-04-10',
                travelers: 3,
                addons: ['insurance', 'guide', 'upgrade'],
                basePrice: 59999,
                addonsPrice: 9499,
                totalPrice: 189496,
                bookingDate: '2026-01-25T11:15:00',
                status: 'confirmed'
            }
        ];
        localStorage.setItem('bookings', JSON.stringify(sampleBookings));
    }
}

// Get all bookings
function getBookings() {
    const bookings = localStorage.getItem('bookings');
    return bookings ? JSON.parse(bookings) : [];
}

// Save bookings
function saveBookings(bookings) {
    localStorage.setItem('bookings', JSON.stringify(bookings));
}

// Add new booking
function addBooking(bookingData) {
    const bookings = getBookings();
    const newBooking = {
        id: generateBookingId(),
        ...bookingData,
        bookingDate: new Date().toISOString(),
        status: 'pending'
    };
    
    bookings.push(newBooking);
    saveBookings(bookings);
    
    // Send to Google Sheets
    sendToGoogleSheets(newBooking);
    
    return newBooking;
}

// Generate unique booking ID
function generateBookingId() {
    const bookings = getBookings();
    const lastId = bookings.length > 0 ? parseInt(bookings[bookings.length - 1].id.replace('BKG', '')) : 0;
    return 'BKG' + String(lastId + 1).padStart(3, '0');
}

// Update booking
function updateBooking(bookingId, updates) {
    const bookings = getBookings();
    const index = bookings.findIndex(b => b.id === bookingId);
    
    if (index !== -1) {
        bookings[index] = { ...bookings[index], ...updates };
        saveBookings(bookings);
        return bookings[index];
    }
    return null;
}

// Delete booking
function deleteBooking(bookingId) {
    let bookings = getBookings();
    bookings = bookings.filter(b => b.id !== bookingId);
    saveBookings(bookings);
    return true;
}

// Get booking by ID
function getBookingById(bookingId) {
    const bookings = getBookings();
    return bookings.find(b => b.id === bookingId);
}

// Search bookings
function searchBookings(query) {
    const bookings = getBookings();
    const lowerQuery = query.toLowerCase();
    
    return bookings.filter(booking => 
        booking.id.toLowerCase().includes(lowerQuery) ||
        booking.firstName.toLowerCase().includes(lowerQuery) ||
        booking.lastName.toLowerCase().includes(lowerQuery) ||
        booking.email.toLowerCase().includes(lowerQuery) ||
        booking.phone.includes(query) ||
        booking.packageName.toLowerCase().includes(lowerQuery)
    );
}

// Filter bookings
function filterBookings(filters) {
    let bookings = getBookings();
    
    if (filters.package && filters.package !== 'all') {
        bookings = bookings.filter(b => b.package === filters.package);
    }
    
    if (filters.status && filters.status !== 'all') {
        bookings = bookings.filter(b => b.status === filters.status);
    }
    
    if (filters.dateFrom) {
        bookings = bookings.filter(b => new Date(b.travelDate) >= new Date(filters.dateFrom));
    }
    
    if (filters.dateTo) {
        bookings = bookings.filter(b => new Date(b.travelDate) <= new Date(filters.dateTo));
    }
    
    return bookings;
}

// Get analytics
function getAnalytics() {
    const bookings = getBookings();
    
    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
    const pendingBookings = bookings.filter(b => b.status === 'pending').length;
    const totalRevenue = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
    
    // Most booked package
    const packageCounts = {};
    bookings.forEach(b => {
        packageCounts[b.packageName] = (packageCounts[b.packageName] || 0) + 1;
    });
    
    const mostBooked = Object.keys(packageCounts).length > 0 
        ? Object.keys(packageCounts).reduce((a, b) => packageCounts[a] > packageCounts[b] ? a : b)
        : 'N/A';
    
    // Recent bookings (last 5)
    const recentBookings = [...bookings]
        .sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate))
        .slice(0, 5);
    
    return {
        totalBookings,
        confirmedBookings,
        pendingBookings,
        totalRevenue,
        mostBooked,
        recentBookings
    };
}

// Export to CSV
function exportToCSV() {
    const bookings = getBookings();
    
    const headers = [
        'Booking ID', 'First Name', 'Last Name', 'Email', 'Phone', 
        'City', 'State', 'Package', 'Travel Date', 'Travelers', 
        'Add-ons', 'Total Price', 'Status', 'Booking Date'
    ];
    
    const rows = bookings.map(b => [
        b.id,
        b.firstName,
        b.lastName,
        b.email,
        b.phone,
        b.city,
        b.state,
        b.packageName,
        b.travelDate,
        b.travelers,
        b.addons.join('; '),
        '₹' + b.totalPrice.toLocaleString('en-IN'),
        b.status,
        new Date(b.bookingDate).toLocaleString('en-IN')
    ]);
    
    const csv = [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
    
    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Send to Google Sheets
async function sendToGoogleSheets(booking) {
    if (!GOOGLE_SHEETS_URL || GOOGLE_SHEETS_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
        console.log('Google Sheets URL not configured');
        return;
    }
    
    try {
        const response = await fetch(GOOGLE_SHEETS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(booking)
        });
        
        console.log('Booking sent to Google Sheets');
    } catch (error) {
        console.error('Error sending to Google Sheets:', error);
    }
}

// Authentication
function isAdminLoggedIn() {
    return localStorage.getItem('adminLoggedIn') === 'true' || 
           sessionStorage.getItem('adminLoggedIn') === 'true';
}

function isCustomerLoggedIn() {
    return localStorage.getItem('customerLoggedIn') === 'true' || 
           sessionStorage.getItem('customerLoggedIn') === 'true';
}

function logout() {
    const isAdmin = localStorage.getItem('adminLoggedIn') === 'true' || 
                    sessionStorage.getItem('adminLoggedIn') === 'true';
    
    localStorage.removeItem('adminLoggedIn');
    localStorage.removeItem('customerLoggedIn');
    sessionStorage.removeItem('adminLoggedIn');
    sessionStorage.removeItem('customerLoggedIn');
    
    // Redirect based on user type
    if (isAdmin) {
        window.location.href = 'admin-login.html';
    } else {
        window.location.href = 'customer-login.html';
    }
}

// Initialize data on load
initializeData();
