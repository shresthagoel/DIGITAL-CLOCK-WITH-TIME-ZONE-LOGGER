// Global variables
let currentTimezone = 'UTC';
let visitLog = [];
let worldMap = null;
let is24HourFormat = false;

const CITY_TIMEZONES = {
    'city-newyork': 'America/New_York',
    'city-london': 'Europe/London',
    'city-dubai': 'Asia/Dubai',
    'city-tokyo': 'Asia/Tokyo',
    'city-sydney': 'Australia/Sydney',
    'city-delhi': 'Asia/Kolkata'
};

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log('Starting initialization...');
        detectUserTimezone();
        console.log('Timezone detected');

        initTimeFormatToggle();
        console.log('Time format toggle initialized');
        
        loadVisitLog();
        console.log('Visit log loaded');
        
        recordVisit();
        console.log('Visit recorded');
        
        setTimeout(function() {
            console.log('Generating map...');
            generateWorldMap();
            console.log('Map generated');
        }, 100);
        
        updateClocks();
        console.log('Clocks updated');
        
        setInterval(updateClocks, 1000);
        // Day/night overlay not needed with Leaflet map
        // updateDayNightOverlay();
        // setInterval(updateDayNightOverlay, 60000);
        
        // Initialize settings button
        initSettingsButton();

        // Apply saved theme selection
        const savedTheme = localStorage.getItem('clockTheme');
        if (savedTheme === 'light') {
            document.body.classList.add('light');
        }

        console.log('Initialization complete!');
        
        // Test function - call testTimezoneChange() in console to test if timezone changing works
        window.testTimezoneChange = function() {
            console.log('=== TEST: Changing timezone to Asia/Tokyo ===');
            changeTimezone('Asia/Tokyo');
        };
        console.log('Test function available: testTimezoneChange()');
    } catch (error) {
        console.error('Initialization error:', error);
    }
});

/**
 * Detect user's timezone using browser API
 */
function detectUserTimezone() {
    try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        currentTimezone = timezone;
        const timezoneInfo = document.getElementById('timezoneInfo');
        if (timezoneInfo) {
            timezoneInfo.textContent = `Your Timezone: ${timezone}`;
        }
        console.log('Timezone detected:', timezone);
    } catch (error) {
        console.error('Timezone detection error:', error);
        currentTimezone = 'UTC';
        const timezoneInfo = document.getElementById('timezoneInfo');
        if (timezoneInfo) {
            timezoneInfo.textContent = 'Timezone: UTC';
        }
    }
}

/**
 * Generate world map with country borders and timezone coloring
 */
const COUNTRY_DATA = {
    'USA': { timezone: 'America/New_York', color: '#FF6B6B', paths: ['M 50,120 L 200,100 L 210,280 L 50,250 Z'] },
    'Canada': { timezone: 'America/Toronto', color: '#FF6B6B', paths: ['M 80,50 L 200,40 L 200,120 L 80,110 Z'] },
    'Mexico': { timezone: 'America/Mexico_City', color: '#FF8B7B', paths: ['M 80,220 L 150,210 L 160,280 L 90,290 Z'] },
    'Brazil': { timezone: 'America/Sao_Paulo', color: '#FF8B7B', paths: ['M 240,250 L 290,240 L 300,420 L 250,410 Z'] },
    'Chile': { timezone: 'America/Santiago', color: '#FF9B8B', paths: ['M 200,290 L 220,300 L 215,480 L 205,470 Z'] },
    'Argentina': { timezone: 'America/Argentina/Buenos_Aires', color: '#FF9B8B', paths: ['M 220,340 L 260,330 L 255,480 L 225,490 Z'] },
    'Colombia': { timezone: 'America/Bogota', color: '#FF8B7B', paths: ['M 140,240 L 170,230 L 165,300 L 135,310 Z'] },
    'Peru': { timezone: 'America/Lima', color: '#FFA09B', paths: ['M 150,280 L 190,270 L 185,380 L 155,390 Z'] },
    'UK': { timezone: 'Europe/London', color: '#4ECDC4', paths: ['M 480,80 L 510,75 L 515,120 L 485,125 Z'] },
    'Ireland': { timezone: 'Europe/Dublin', color: '#4ECDC4', paths: ['M 465,85 L 480,82 L 482,110 L 468,112 Z'] },
    'France': { timezone: 'Europe/Paris', color: '#44A08D', paths: ['M 510,85 L 550,80 L 555,130 L 512,135 Z'] },
    'Germany': { timezone: 'Europe/Berlin', color: '#44A08D', paths: ['M 550,75 L 590,72 L 595,120 L 552,123 Z'] },
    'Italy': { timezone: 'Europe/Rome', color: '#44A08D', paths: ['M 560,130 L 580,128 L 582,180 L 562,182 Z'] },
    'Spain': { timezone: 'Europe/Madrid', color: '#4ECDC4', paths: ['M 490,110 L 520,108 L 523,160 L 492,162 Z'] },
    'Portugal': { timezone: 'Europe/Lisbon', color: '#4ECDC4', paths: ['M 470,115 L 490,113 L 492,150 L 472,152 Z'] },
    'Poland': { timezone: 'Europe/Warsaw', color: '#44A08D', paths: ['M 580,70 L 620,68 L 622,110 L 582,112 Z'] },
    'Russia': { timezone: 'Europe/Moscow', color: '#38A16950', paths: ['M 600,60 L 850,50 L 845,150 L 605,160 Z'] },
    'Greece': { timezone: 'Europe/Athens', color: '#44A08D', paths: ['M 610,150 L 630,148 L 632,180 L 612,182 Z'] },
    'Turkey': { timezone: 'Europe/Istanbul', color: '#95E1D3', paths: ['M 620,130 L 670,128 L 672,160 L 622,162 Z'] },
    'Egypt': { timezone: 'Africa/Cairo', color: '#95E1D3', paths: ['M 600,180 L 650,175 L 655,280 L 605,285 Z'] },
    'South Africa': { timezone: 'Africa/Johannesburg', color: '#95E1D3', paths: ['M 650,350 L 700,345 L 705,480 L 655,485 Z'] },
    'Kenya': { timezone: 'Africa/Nairobi', color: '#95E1D3', paths: ['M 700,280 L 730,278 L 732,360 L 702,362 Z'] },
    'Nigeria': { timezone: 'Africa/Lagos', color: '#95E1D3', paths: ['M 580,220 L 610,218 L 612,300 L 582,302 Z'] },
    'Morocco': { timezone: 'Africa/Casablanca', color: '#95E1D3', paths: ['M 520,140 L 550,138 L 552,200 L 522,202 Z'] },
    'Israel': { timezone: 'Asia/Jerusalem', color: '#FFD89B', paths: ['M 680,170 L 700,169 L 701,185 L 681,186 Z'] },
    'Saudi Arabia': { timezone: 'Asia/Riyadh', color: '#FFD89B', paths: ['M 700,190 L 750,185 L 752,270 L 702,275 Z'] },
    'UAE': { timezone: 'Asia/Dubai', color: '#FFD89B', paths: ['M 740,210 L 770,208 L 771,240 L 741,242 Z'] },
    'Iran': { timezone: 'Asia/Tehran', color: '#FFC88B', paths: ['M 720,160 L 780,155 L 782,210 L 722,215 Z'] },
    'Pakistan': { timezone: 'Asia/Karachi', color: '#FFC88B', paths: ['M 750,200 L 800,195 L 802,260 L 752,265 Z'] },
    'India': { timezone: 'Asia/Kolkata', color: '#FFC88B', paths: ['M 800,220 L 850,215 L 852,300 L 802,305 Z'] },
    'Afghanistan': { timezone: 'Asia/Kabul', color: '#FFC88B', paths: ['M 760,170 L 810,165 L 810,210 L 760,215 Z'] },
    'Thailand': { timezone: 'Asia/Bangkok', color: '#66ECFF', paths: ['M 860,260 L 900,255 L 902,310 L 862,315 Z'] },
    'Vietnam': { timezone: 'Asia/Ho_Chi_Minh', color: '#66ECFF', paths: ['M 900,250 L 920,248 L 922,310 L 902,312 Z'] },
    'Cambodia': { timezone: 'Asia/Phnom_Penh', color: '#66ECFF', paths: ['M 880,270 L 910,268 L 912,310 L 882,312 Z'] },
    'Myanmar': { timezone: 'Asia/Yangon', color: '#66ECFF', paths: ['M 840,250 L 880,245 L 882,310 L 842,315 Z'] },
    'Malaysia': { timezone: 'Asia/Kuala_Lumpur', color: '#66ECFF', paths: ['M 880,310 L 910,308 L 912,360 L 882,362 Z'] },
    'Indonesia': { timezone: 'Asia/Jakarta', color: '#66ECFF', paths: ['M 900,320 L 960,315 L 962,380 L 902,385 Z'] },
    'Philippines': { timezone: 'Asia/Manila', color: '#66ECFF', paths: ['M 930,280 L 950,278 L 952,330 L 932,332 Z'] },
    'Singapore': { timezone: 'Asia/Singapore', color: '#66ECFF', paths: ['M 910,330 L 920,328 L 922,340 L 912,342 Z'] },
    'China': { timezone: 'Asia/Shanghai', color: '#66ECFF', paths: ['M 880,180 L 980,170 L 982,280 L 882,290 Z'] },
    'Japan': { timezone: 'Asia/Tokyo', color: '#9575FF', paths: ['M 960,200 L 990,195 L 992,280 L 962,285 Z'] },
    'South Korea': { timezone: 'Asia/Seoul', color: '#9575FF', paths: ['M 930,190 L 960,188 L 962,230 L 932,232 Z'] },
    'North Korea': { timezone: 'Asia/Pyongyang', color: '#9575FF', paths: ['M 920,175 L 950,173 L 952,200 L 922,202 Z'] },
    'Mongolia': { timezone: 'Asia/Ulaanbaatar', color: '#66ECFF', paths: ['M 880,140 L 950,135 L 952,190 L 882,195 Z'] },
    'Taiwan': { timezone: 'Asia/Taipei', color: '#9575FF', paths: ['M 950,240 L 970,238 L 972,290 L 952,292 Z'] },
    'Hong Kong': { timezone: 'Asia/Hong_Kong', color: '#9575FF', paths: ['M 945,265 L 960,264 L 961,280 L 946,281 Z'] },
    'Australia': { timezone: 'Australia/Sydney', color: '#9575FF', paths: ['M 920,400 L 980,395 L 982,500 L 922,505 Z'] },
    'New Zealand': { timezone: 'Pacific/Auckland', color: '#9575FF', paths: ['M 970,480 L 990,478 L 992,550 L 972,552 Z'] },
};

function generateWorldMap() {
    try {
        const mapContainer = document.getElementById('worldMap');
        
        if (!mapContainer) {
            console.error('Map container not found!');
            return;
        }
        
        console.log('Initializing Leaflet map...');
        
        // Initialize Leaflet map centered on world
        worldMap = L.map('worldMap', {
            center: [20, 0],
            zoom: 2,
            minZoom: 2,
            maxZoom: 5,
            zoomControl: true,
            scrollWheelZoom: true
        });
        
        // Add OpenStreetMap tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(worldMap);
        
        // Define timezone regions with coordinates
        const timezoneRegions = [
            // North America
            { name: 'USA', timezone: 'America/New_York', bounds: [[25, -125], [49, -66]], color: '#FF6B6B' },
            { name: 'Canada', timezone: 'America/Toronto', bounds: [[41, -141], [83, -52]], color: '#FF6B6B' },
            { name: 'Mexico', timezone: 'America/Mexico_City', bounds: [[14, -117], [32, -87]], color: '#FF8B7B' },
            // South America
            { name: 'Brazil', timezone: 'America/Sao_Paulo', bounds: [[-33, -73], [5, -35]], color: '#FF8B7B' },
            { name: 'Argentina', timezone: 'America/Argentina/Buenos_Aires', bounds: [[-55, -73], [-21, -53]], color: '#FF9B8B' },
            // Europe
            { name: 'UK', timezone: 'Europe/London', bounds: [[50, -8], [59, 2]], color: '#4ECDC4' },
            { name: 'France', timezone: 'Europe/Paris', bounds: [[42, -5], [51, 8]], color: '#44A08D' },
            { name: 'Germany', timezone: 'Europe/Berlin', bounds: [[47, 6], [55, 15]], color: '#38A169' },
            { name: 'Sweden', timezone: 'Europe/Stockholm', bounds: [[55, 11], [69, 24]], color: '#44A08D' },
            { name: 'Russia', timezone: 'Europe/Moscow', bounds: [[51, 19], [67, 169]], color: '#38A169' },
            // Middle East & Africa
            { name: 'Turkey', timezone: 'Asia/Istanbul', bounds: [[35, 26], [42, 45]], color: '#F4A261' },
            { name: 'Egypt', timezone: 'Africa/Cairo', bounds: [[22, 25], [31, 35]], color: '#95E1D3' },
            { name: 'Saudi Arabia', timezone: 'Asia/Riyadh', bounds: [[16, 32], [33, 56]], color: '#FFD89B' },
            { name: 'UAE', timezone: 'Asia/Dubai', bounds: [[23, 51], [26, 56]], color: '#FFC88B' },
            { name: 'South Africa', timezone: 'Africa/Johannesburg', bounds: [[-47, 16], [-22, 33]], color: '#95E1D3' },
            // Asia
            { name: 'India', timezone: 'Asia/Kolkata', bounds: [[8, 68], [35, 97]], color: '#FFC88B' },
            { name: 'China', timezone: 'Asia/Shanghai', bounds: [[18, 73], [53, 135]], color: '#66ECFF' },
            { name: 'Thailand', timezone: 'Asia/Bangkok', bounds: [[5, 97], [21, 105]], color: '#66ECFF' },
            { name: 'Japan', timezone: 'Asia/Tokyo', bounds: [[30, 130], [45, 145]], color: '#9575FF' },
            // Oceania
            { name: 'Australia', timezone: 'Australia/Sydney', bounds: [[-44, 113], [-10, 154]], color: '#9575FF' },
            { name: 'New Zealand', timezone: 'Pacific/Auckland', bounds: [[-47, 166], [-34, 178]], color: '#9575FF' }
        ];
        
        // Add rectangular regions to map
        timezoneRegions.forEach(region => {
            const rectangle = L.rectangle(region.bounds, {
                color: region.color,
                weight: 2,
                opacity: 0.8,
                fill: true,
                fillColor: region.color,
                fillOpacity: 0.4
            }).addTo(worldMap);
            
            // Add hover effect
            rectangle.on('mouseover', function() {
                this.setStyle({ fillOpacity: 0.7, weight: 3 });
            });
            
            rectangle.on('mouseout', function() {
                this.setStyle({ fillOpacity: 0.4, weight: 2 });
            });
            
            // Add click handler
            rectangle.on('click', function(e) {
                console.log('=== Rectangle click detected ===');
                console.log('Region clicked:', region.name);
                console.log('Timezone:', region.timezone);
                
                // If using alert here, some browsers briefly show a blank page overlay.
                // No alert helps keep visual stable.
                // alert('You clicked: ' + region.name + '\nChanging to: ' + region.timezone);

                if (e && e.originalEvent) {
                    e.originalEvent.stopPropagation();
                }
                handleCountryClick(null, region.timezone);
                // Keep map view stable, no forced fit bounds to avoid transform artifacts
                // worldMap.fitBounds(rectangle.getBounds());
                console.log('=== Rectangle click handling complete ===');
            });
            
            // Bind popup with compact styling to avoid blank padding
            rectangle.bindPopup(
                `<strong>${region.name}</strong><br><small>Timezone: ${region.timezone}</small>`,
                {
                    maxWidth: 180,
                    minWidth: 150,
                    closeButton: true,
                    autoClose: true,
                    keepInView: true,
                    className: 'custom-timezone-popup'
                }
            );
        });
        
        console.log('Leaflet map initialized with ' + timezoneRegions.length + ' regions');
    } catch (error) {
        console.error('Error generating map:', error);
    }
}

/**
 * Handle country click
 */
function handleCountryClick(element, timezone) {
    try {
        console.log('=== handleCountryClick called ===');
        console.log('Element:', element);
        console.log('Timezone parameter:', timezone);
        
        // Handle null element (from Leaflet map clicks)
        if (element) {
            console.log('Element exists, adding opacity effect');
            element.style.opacity = '0.6';
            setTimeout(() => {
                element.style.opacity = '1';
            }, 200);
        } else {
            console.log('Element is null (expected for Leaflet)');
        }
        
        changeTimezone(timezone);
        
        // Keep map scrolling behavior as requested: auto-scroll to clock section
        const clockSection = document.querySelector('.clock-section');
        if (clockSection) {
            console.log('Scrolling to clock section');
            clockSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            console.error('Clock section not found!');
        }
        console.log('=== handleCountryClick complete ===');
    } catch (error) {
        console.error('Error in handleCountryClick:', error);
    }
}

/**
 * Change the current timezone
 */
function changeTimezone(timezone) {
    try {
        console.log('=== changeTimezone called ===');
        console.log('Changing timezone TO:', timezone);
        console.log('Previous timezone WAS:', currentTimezone);
        
        currentTimezone = timezone;
        console.log('currentTimezone variable is NOW:', currentTimezone);
        
        // Get country name from timezone
        const countryName = getCountryFromTimezone(timezone);
        console.log('Country name:', countryName);
        
        const timezoneInfo = document.getElementById('timezoneInfo');
        if (timezoneInfo) {
            const newText = `Selected Timezone: ${timezone} (${countryName})`;
            timezoneInfo.textContent = newText;
            console.log('Updated timezone info element to:', newText);
            
            // Flash effect to show change
            timezoneInfo.style.backgroundColor = '#667eea';
            timezoneInfo.style.color = 'white';
            timezoneInfo.style.padding = '10px';
            timezoneInfo.style.borderRadius = '5px';
            setTimeout(() => {
                timezoneInfo.style.backgroundColor = 'transparent';
                timezoneInfo.style.color = 'white';
            }, 500);
        } else {
            console.error('timezoneInfo element not found!');
        }
        
        console.log('Calling updateClocks now...');
        updateClocks();
        console.log('updateClocks completed');
        console.log('=== changeTimezone finished ===');
    } catch (error) {
        console.error('Error changing timezone:', error);
    }
}

/**
 * Get current time in specified timezone
 */
function getTimeInTimezone(timezone) {
    const now = new Date();
    try {
        console.log('getTimeInTimezone called with:', timezone);
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        const parts = formatter.formatToParts(now);
        console.log('Formatter parts:', parts);
        
        const time = {};
        parts.forEach(part => {
            if (part.type !== 'literal') {
                time[part.type] = parseInt(part.value, 10);
            }
        });
        
        const result = {
            hours: time.hour || 0,
            minutes: time.minute || 0,
            seconds: time.second || 0
        };
        console.log('Returning time object:', result);
        return result;
    } catch (error) {
        console.error('Error getting time for timezone:', timezone, error);
        return { hours: 0, minutes: 0, seconds: 0 };
    }
}

/**
 * Get day of week in specified timezone
 */
function getDayInTimezone(timezone) {
    const now = new Date();
    try {
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            weekday: 'long'
        });
        return formatter.format(now);
    } catch (error) {
        console.error('Error getting day for timezone:', timezone, error);
        return 'Monday';
    }
}

/**
 * Format time as HH:MM or HH:MM:SS
 */
function formatTime(hours, minutes, seconds, includeSeconds = false) {
    const period = hours >= 12 ? 'PM' : 'AM';
    let displayHours = hours;

    if (!is24HourFormat) {
        displayHours = ((hours + 11) % 12) + 1; // 12h conversion
    }

    const hh = String(displayHours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');

    if (includeSeconds) {
        const ss = String(seconds).padStart(2, '0');
        return is24HourFormat ? `${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss} ${period}`;
    }

    return is24HourFormat ? `${hh}:${mm}` : `${hh}:${mm} ${period}`;
}

function updateTimeFormatButton() {
    const toggle = document.getElementById('timeFormatToggle');
    if (!toggle) return;
    if (is24HourFormat) {
        toggle.textContent = 'Switch to 12H';
    } else {
        toggle.textContent = 'Switch to 24H';
    }
}

function initTimeFormatToggle() {
    const toggle = document.getElementById('timeFormatToggle');
    if (!toggle) {
        console.warn('Time format toggle button not found');
        return;
    }

    updateTimeFormatButton();

    toggle.addEventListener('click', () => {
        is24HourFormat = !is24HourFormat;
        updateTimeFormatButton();
        updateClocks();
    });
}

function initSettingsButton() {
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsOverlay = document.getElementById('settingsModalOverlay');
    const settingsPanel = document.getElementById('settingsPanel');
    const themeToggle = document.getElementById('themeToggle');
    const closeSettings = document.getElementById('closeSettings');

    if (!settingsBtn || !settingsOverlay || !settingsPanel) {
        console.warn('Settings button or panel not found');
        return;
    }

    function openSettings() {
        settingsOverlay.classList.add('open');
        settingsOverlay.setAttribute('aria-hidden', 'false');
        console.log('Settings overlay opened.');
    }

    function closeSettingsOverlay() {
        settingsOverlay.classList.remove('open');
        settingsOverlay.setAttribute('aria-hidden', 'true');
        console.log('Settings overlay closed.');
    }

    settingsBtn.addEventListener('click', () => {
        if (settingsOverlay.classList.contains('open')) {
            closeSettingsOverlay();
        } else {
            openSettings();
        }
    });

    settingsOverlay.addEventListener('click', (event) => {
        if (event.target === settingsOverlay) {
            closeSettingsOverlay();
        }
    });

    if (closeSettings) {
        closeSettings.addEventListener('click', closeSettingsOverlay);
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentMode = document.body.classList.contains('light') ? 'light' : 'dark';
            const newMode = currentMode === 'light' ? 'dark' : 'light';
            document.body.classList.toggle('light');
            localStorage.setItem('clockTheme', newMode);
            console.log('Theme switched to:', newMode);
            closeSettingsOverlay();
        });
    }
}

/**
 * Draw the analog clock
 */
/**
 * Draw the analog clock with neon green theme
 */
function drawAnalogClock() {
    try {
        console.log('drawAnalogClock called, currentTimezone:', currentTimezone);
        const canvas = document.getElementById('analogClock');
        
        if (!canvas) {
            console.error('Canvas element not found!');
            return;
        }
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.error('Canvas context not available!');
            return;
        }
        
        const radius = canvas.width / 2;
        const centerX = radius;
        const centerY = radius;

        // Get current time in selected timezone
        const time = getTimeInTimezone(currentTimezone);
        console.log('Analog clock time:', time);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw outer glow
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius - 10, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(0, 255, 65, 0.1)';
        ctx.fill();

        // Draw clock face with dark background
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius - 10, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(10, 15, 30, 0.85)';
        ctx.fill();
        
        // Inner glow effect
        ctx.shadowColor = 'rgba(0, 255, 65, 0.3)';
        ctx.shadowBlur = 20;
        ctx.strokeStyle = 'rgba(0, 255, 65, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Draw hour marks and numbers
        ctx.fillStyle = '#00ff41';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        for (let i = 0; i < 12; i++) {
            const angle = (i * 30) * Math.PI / 180;
            
            // Draw marks - thicker for hours, thinner for quarters
            const isMajor = (i % 3 === 0);
            const x1 = centerX + (radius - 30) * Math.sin(angle);
            const y1 = centerY - (radius - 30) * Math.cos(angle);
            const x2 = centerX + (radius - (isMajor ? 10 : 15)) * Math.sin(angle);
            const y2 = centerY - (radius - (isMajor ? 10 : 15)) * Math.cos(angle);

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = '#00ff41';
            ctx.lineWidth = isMajor ? 3 : 1.5;
            ctx.shadowColor = 'rgba(0, 255, 65, 0.5)';
            ctx.shadowBlur = 8;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Draw numbers only at major positions
            if (isMajor) {
                const num = i === 0 ? 12 : i;
                const numX = centerX + (radius - 48) * Math.sin(angle);
                const numY = centerY - (radius - 48) * Math.cos(angle);
                
                ctx.shadowColor = 'rgba(0, 255, 65, 0.4)';
                ctx.shadowBlur = 10;
                ctx.fillText(num, numX, numY);
                ctx.shadowBlur = 0;
            }
        }

        // Draw center dot with enhanced glow
        ctx.beginPath();
        ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#00ff41';
        ctx.shadowColor = 'rgba(0, 255, 65, 0.8)';
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Inner circle of center dot
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(0, 255, 65, 0.5)';
        ctx.fill();

        // Draw hour hand
        const hourAngle = ((time.hours % 12) + time.minutes / 60) * 30 * Math.PI / 180;
        drawNeonHand(ctx, centerX, centerY, hourAngle, radius * 0.5, 6, '#00ff41', 'primary');

        // Draw minute hand
        const minuteAngle = (time.minutes + time.seconds / 60) * 6 * Math.PI / 180;
        drawNeonHand(ctx, centerX, centerY, minuteAngle, radius * 0.75, 4, '#00dd33', 'secondary');

        // Draw second hand with cyan color
        const secondAngle = time.seconds * 6 * Math.PI / 180;
        drawNeonHand(ctx, centerX, centerY, secondAngle, radius * 0.85, 2, '#00ffff', 'accent');

    } catch (error) {
        console.error('Error drawing analog clock:', error);
    }
}

/**
 * Helper function to draw stylish neon hands with glow
 */
function drawNeonHand(ctx, centerX, centerY, angle, length, width, color, type) {
    // Draw outer glow
    ctx.beginPath();
    ctx.lineWidth = width + 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', ', 0.2)');
    ctx.shadowColor = color.replace('rgb', 'rgba').replace(')', ', 0.6)');
    ctx.shadowBlur = 16;
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + length * Math.sin(angle),
        centerY - length * Math.cos(angle)
    );
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw main hand
    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.shadowColor = color.replace('rgb', 'rgba').replace(')', ', 0.8)');
    ctx.shadowBlur = 12;
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + length * Math.sin(angle),
        centerY - length * Math.cos(angle)
    );
    ctx.stroke();
    ctx.shadowBlur = 0;
}

/**
 * Update all clocks
 */
/**
 * Update all clocks
 */
function updateClocks() {
    try {
        console.log('updateClocks called, currentTimezone:', currentTimezone);
        
        // Update analog clock
        drawAnalogClock();
        console.log('Analog clock drawn');

        // Update digital clock
        const time = getTimeInTimezone(currentTimezone);
        console.log('Time in timezone', currentTimezone, ':', time);
        
        const digitalDisplay = document.getElementById('digitalClock');
        if (digitalDisplay) {
            const formatted = formatTime(time.hours, time.minutes, time.seconds, true);
            console.log('Updating digital display to:', formatted);
            digitalDisplay.textContent = formatted;
        } else {
            console.error('Digital clock element not found!');
        }

        // Update day display
        const dayDisplay = document.getElementById('dayDisplay');
        if (dayDisplay) {
            const day = getDayInTimezone(currentTimezone);
            dayDisplay.textContent = day;
        }

        // Update city clocks
        for (const [elementId, timezone] of Object.entries(CITY_TIMEZONES)) {
            const cityTime = getTimeInTimezone(timezone);
            const element = document.getElementById(elementId);
            if (element) {
                element.textContent = formatTime(cityTime.hours, cityTime.minutes, cityTime.seconds, false);
            }
        }
        console.log('All clocks updated');
    } catch (error) {
        console.error('Error updating clocks:', error);
    }
}

/**
 * Update day/night overlay on the map
 */
function updateDayNightOverlay() {
    const now = new Date();
    const utcHours = now.getUTCHours();
    const utcMinutes = now.getUTCMinutes();
    const utcSeconds = now.getUTCSeconds();
    const utcTime = utcHours + utcMinutes / 60 + utcSeconds / 3600;

    // Calculate sun position
    // Sun moves 360 degrees in 24 hours = 15 degrees per hour
    // At UTC time 0 (midnight), sun is at 180 degrees (opposite side of Earth, middle of night)
    // At UTC time 12 (noon), sun is at 0 degrees (center of map, daytime)
    const sunLongitude = ((utcTime - 12) * 15) % 360;

    const nightOverlay = document.getElementById('nightOverlay');
    if (nightOverlay) {
        // SVG viewBox is 0 0 960 600
        // Center is at cx=480, cy=300
        // Sun position: 0 degrees is at right (960), 90 degrees is at bottom (600), 180 degrees is at left (0)
        const sunX = 480 + (300 * Math.cos((sunLongitude - 90) * Math.PI / 180));
        const sunY = 300 + (250 * Math.sin((sunLongitude - 90) * Math.PI / 180));
        
        nightOverlay.setAttribute('cx', sunX);
        nightOverlay.setAttribute('cy', sunY);
    }
}

/**
 * Load visit log from localStorage
 */
function loadVisitLog() {
    try {
        const stored = localStorage.getItem('visitLog');
        if (stored) {
            visitLog = JSON.parse(stored);
        } else {
            visitLog = [];
        }
        displayVisitLog();
    } catch (error) {
        console.error('Error loading visit log:', error);
        visitLog = [];
    }
}

/**
 * Record a visit with date, time, and country
 */
function recordVisit() {
    // Get current date and time
    const now = new Date();
    const dateTime = now.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });

    // Get country from timezone or use geolocation
    const country = getCountryFromTimezone(currentTimezone);

    // Create visit entry
    const visit = {
        dateTime: dateTime,
        country: country,
        timezone: currentTimezone,
        timestamp: now.getTime()
    };

    // Add to log (keep only last 50 entries)
    visitLog.unshift(visit);
    if (visitLog.length > 50) {
        visitLog.pop();
    }

    // Save to localStorage (simulating XML storage)
    saveVisitLog();
    displayVisitLog();
}

/**
 * Get country from timezone
 */
function getCountryFromTimezone(timezone) {
    const countryMap = {
        // North Americas
        'America/New_York': 'United States (EST)',
        'America/Toronto': 'Canada (EST)',
        'America/Los_Angeles': 'United States (PST)',
        'America/Denver': 'United States (MST)',
        'America/Chicago': 'United States (CST)',
        'America/Mexico_City': 'Mexico',
        
        // South Americas
        'America/Sao_Paulo': 'Brazil',
        'America/Santiago': 'Chile',
        'America/Argentina/Buenos_Aires': 'Argentina',
        'America/Bogota': 'Colombia',
        'America/Lima': 'Peru',
        
        // Europe
        'Europe/London': 'United Kingdom',
        'Europe/Dublin': 'Ireland',
        'Europe/Paris': 'France',
        'Europe/Berlin': 'Germany',
        'Europe/Rome': 'Italy',
        'Europe/Madrid': 'Spain',
        'Europe/Lisbon': 'Portugal',
        'Europe/Warsaw': 'Poland',
        'Europe/Moscow': 'Russia',
        'Europe/Athens': 'Greece',
        'Europe/Istanbul': 'Turkey',
        
        // Africa
        'Africa/Cairo': 'Egypt',
        'Africa/Johannesburg': 'South Africa',
        'Africa/Nairobi': 'Kenya',
        'Africa/Lagos': 'Nigeria',
        'Africa/Casablanca': 'Morocco',
        
        // Middle East
        'Asia/Jerusalem': 'Israel',
        'Asia/Riyadh': 'Saudi Arabia',
        'Asia/Dubai': 'United Arab Emirates',
        'Asia/Tehran': 'Iran',
        'Asia/Kabul': 'Afghanistan',
        
        // South Asia
        'Asia/Karachi': 'Pakistan',
        'Asia/Kolkata': 'India',
        
        // Southeast Asia
        'Asia/Bangkok': 'Thailand',
        'Asia/Ho_Chi_Minh': 'Vietnam',
        'Asia/Phnom_Penh': 'Cambodia',
        'Asia/Yangon': 'Myanmar',
        'Asia/Kuala_Lumpur': 'Malaysia',
        'Asia/Jakarta': 'Indonesia',
        'Asia/Manila': 'Philippines',
        'Asia/Singapore': 'Singapore',
        
        // East Asia
        'Asia/Shanghai': 'China',
        'Asia/Tokyo': 'Japan',
        'Asia/Seoul': 'South Korea',
        'Asia/Pyongyang': 'North Korea',
        'Asia/Taipei': 'Taiwan',
        'Asia/Hong_Kong': 'Hong Kong',
        'Asia/Ulaanbaatar': 'Mongolia',
        
        // Oceania
        'Australia/Sydney': 'Australia',
        'Pacific/Auckland': 'New Zealand',
        
        'Atlantic/Azores': 'Portugal',
        'UTC': 'UTC (Universal)'
    };

    if (countryMap[timezone]) {
        return countryMap[timezone];
    }

    // Extract country from timezone
    const parts = timezone.split('/');
    if (parts.length === 2) {
        return parts[1].replace(/_/g, ' ');
    }

    return 'Unknown';
}

/**
 * Save visit log (simulate XML structure in localStorage)
 */
function saveVisitLog() {
    try {
        // Create XML-like structure
        let xmlContent = '<?xml version="1.0" encoding="UTF-8"?>\n<visits>\n';

        visitLog.forEach(visit => {
            xmlContent += `  <visit>\n`;
            xmlContent += `    <dateTime>${escapeXml(visit.dateTime)}</dateTime>\n`;
            xmlContent += `    <country>${escapeXml(visit.country)}</country>\n`;
            xmlContent += `    <timezone>${escapeXml(visit.timezone)}</timezone>\n`;
            xmlContent += `    <timestamp>${visit.timestamp}</timestamp>\n`;
            xmlContent += `  </visit>\n`;
        });

        xmlContent += '</visits>';

        // Store JSON for functionality, but also have XML representation available
        localStorage.setItem('visitLog', JSON.stringify(visitLog));
        localStorage.setItem('visitLogXML', xmlContent);

        // Also try to save to a file (if permitted)
        saveToFile(xmlContent);
    } catch (error) {
        console.error('Error saving visit log:', error);
    }
}

/**
 * Escape XML special characters
 */
function escapeXml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/**
 * Save XML to file (browser-based download)
 */
function saveToFile(xmlContent) {
    try {
        const blob = new Blob([xmlContent], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        
        // Don't auto-download, but make it available
        // In a real server environment, this would be uploaded to the server
        localStorage.setItem('lastXmlExport', url);
    } catch (error) {
        console.error('Error saving to file:', error);
    }
}

/**
 * Display visit log in the UI
 */
function displayVisitLog() {
    const logList = document.getElementById('visitLog');
    logList.innerHTML = '';

    if (visitLog.length === 0) {
        logList.innerHTML = '<li class="no-visits">No visits recorded yet.</li>';
        return;
    }

    visitLog.forEach(visit => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="visit-info">
                <div class="visit-time">🕐 ${visit.dateTime}</div>
                <div class="visit-country">📍 ${visit.country}</div>
            </div>
        `;
        logList.appendChild(li);
    });
}

/**
 * Clear visit log
 */
function clearVisitLog() {
    if (confirm('Are you sure you want to clear the visit log? This action cannot be undone.')) {
        visitLog = [];
        localStorage.removeItem('visitLog');
        localStorage.removeItem('visitLogXML');
        displayVisitLog();
    }
}

/**
 * Export visit log as XML
 */
function exportVisitLogAsXml() {
    const xml = localStorage.getItem('visitLogXML');
    if (xml) {
        const blob = new Blob([xml], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `visit-log-${new Date().getTime()}.xml`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

/**
 * Get visit log as XML string
 */
function getVisitLogXML() {
    return localStorage.getItem('visitLogXML') || '<?xml version="1.0" encoding="UTF-8"?>\n<visits></visits>';
}

// Fallback for older browsers - polyfill for Intl API if needed
if (!window.Intl) {
    console.warn('Intl API not available. Some features may not work correctly.');
}
