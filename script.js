// ========================================
// DroneWeather Colombia - Script Principal
// ========================================

// ==================== BASE DE DATOS DE DRONES ====================

const DRONES = [
    {
        id: 'dji_mini4pro',
        icon: '🟦',
        name: 'DJI Mini 4 Pro',
        uso: 'Recreativo / Redes sociales',
        peso: 249,        // gramos
        vuelo: 45,        // minutos nominales
        velMax: 58,       // km/h
        alcance: 20,      // km
        camara: '48 MP 4K',
        // Límites operativos
        vientoMax: 38,    // km/h (resistencia real de fábrica ≈ escala beaufort 5)
        tempMin: 0,
        tempMax: 40,
        humMax: 90,
        lluvia: false,    // no resistente al agua
        altitud: 4000,    // metros sobre el nivel del mar (MASL) recomendado
        nota: 'Solo 249 g — exento de muchos registros ANAC'
    },
    {
        id: 'dji_air3',
        icon: '🟩',
        name: 'DJI Air 3',
        uso: 'Fotografía profesional',
        peso: 720,
        vuelo: 46,
        velMax: 75,
        alcance: 20,
        camara: 'Doble 48 MP',
        vientoMax: 43,    // Beaufort 6
        tempMin: -10,
        tempMax: 40,
        humMax: 90,
        lluvia: false,
        altitud: 4000,
        nota: 'Doble cámara gran angular + tele. Ideal para contenido profesional'
    },
    {
        id: 'dji_mavic4pro',
        icon: '🟪',
        name: 'DJI Mavic 4 Pro',
        uso: 'Cine profesional',
        peso: 1050,
        vuelo: 51,
        velMax: 90,
        alcance: 30,
        camara: '100 MP 6K',
        vientoMax: 54,    // Beaufort 7
        tempMin: -10,
        tempMax: 40,
        humMax: 90,
        lluvia: false,
        altitud: 5000,
        nota: 'Sensor Hasselblad 6K. El más robusto al viento de la línea consumer'
    },
    {
        id: 'autel_nano',
        icon: '🟧',
        name: 'Autel EVO Nano+',
        uso: 'Recreativo',
        peso: 249,
        vuelo: 28,
        velMax: 54,
        alcance: 10,
        camara: '50 MP 4K',
        vientoMax: 36,
        tempMin: -10,
        tempMax: 40,
        humMax: 85,
        lluvia: false,
        altitud: 3000,
        nota: 'Alternativa a Mini 4 Pro con menor autonomía de vuelo'
    },
    {
        id: 'dji_avata2',
        icon: '🔴',
        name: 'DJI Avata 2',
        uso: 'FPV y carreras',
        peso: 377,
        vuelo: 23,
        velMax: 97,
        alcance: 13,
        camara: '12 MP 4K',
        vientoMax: 36,
        tempMin: -10,
        tempMax: 40,
        humMax: 85,
        lluvia: false,
        altitud: 4000,
        nota: 'Velocidad extrema pero menor autonomía. No recomendado con viento'
    },
    {
        id: 'dji_inspire3',
        icon: '⬛',
        name: 'DJI Inspire 3',
        uso: 'Producción cinematográfica',
        peso: 3995,
        vuelo: 28,
        velMax: 94,
        alcance: 15,
        camara: '8K Full Frame',
        vientoMax: 61,    // Beaufort 8 - más robusto
        tempMin: -20,
        tempMax: 50,
        humMax: 95,
        lluvia: false,
        altitud: 5000,
        nota: 'Dron de producción. El más robusto a condiciones extremas'
    }
];

let selectedDrone = null;
let lastWeatherData = null;

// ==================== FUNCIONES DEL SELECTOR ====================

function renderDroneGrid() {
    const grid = document.getElementById('droneGrid');
    if (!grid) return;
    grid.innerHTML = '';
    DRONES.forEach(drone => {
        const card = document.createElement('div');
        card.className = 'drone-card';
        card.id = `drone-card-${drone.id}`;
        card.innerHTML = `
            <div class="drone-icon">${drone.icon}</div>
            <div class="drone-name">${drone.name}</div>
            <div class="drone-sub">${drone.uso}</div>
        `;
        card.addEventListener('click', () => selectDrone(drone.id));
        grid.appendChild(card);
    });
}

function selectDrone(id) {
    // Deseleccionar anterior
    document.querySelectorAll('.drone-card').forEach(c => {
        c.classList.remove('selected');
        const badge = c.querySelector('.selected-badge');
        if (badge) badge.remove();
    });

    selectedDrone = DRONES.find(d => d.id === id) || null;
    if (!selectedDrone) return;

    const card = document.getElementById(`drone-card-${id}`);
    if (card) {
        card.classList.add('selected');
        const badge = document.createElement('div');
        badge.className = 'selected-badge';
        badge.textContent = '✓';
        card.appendChild(badge);
    }

    // Mostrar specs
    const infoEl = document.getElementById('selectedDroneInfo');
    const barEl  = document.getElementById('droneSpecsBar');
    if (infoEl && barEl) {
        infoEl.style.display = 'block';
        barEl.innerHTML = `
            <span class="spec-pill">⏱️ ${selectedDrone.vuelo} min</span>
            <span class="spec-pill">💨 Viento máx. ${selectedDrone.vientoMax} km/h</span>
            <span class="spec-pill">⚡ Vel. ${selectedDrone.velMax} km/h</span>
            <span class="spec-pill">📡 ${selectedDrone.alcance} km</span>
            <span class="spec-pill">📷 ${selectedDrone.camara}</span>
            <span class="spec-pill">⚖️ ${selectedDrone.peso} g</span>
            <span class="spec-pill">🏔️ Hasta ${selectedDrone.altitud} msnm</span>
        `;
    }

    // Si ya hay datos de clima, actualizar compatibilidad
    if (lastWeatherData) {
        updateDroneCompatibility(lastWeatherData);
    }
}

function updateDroneCompatibility(weatherData) {
    const panel = document.getElementById('droneCompatPanel');
    const titleEl = document.getElementById('droneCompatTitle');
    const bodyEl  = document.getElementById('droneCompatBody');

    if (!panel || !selectedDrone) {
        if (panel) panel.style.display = 'none';
        return;
    }

    const d = selectedDrone;
    const windKmh  = weatherData.wind?.speed ? weatherData.wind.speed * 3.6 : 0;
    const temp     = weatherData.main?.temp || 20;
    const humidity = weatherData.main?.humidity || 70;
    const rain     = weatherData.rain ? (weatherData.rain['1h'] || weatherData.rain['3h'] || 0) : 0;

    // Altitude por ciudad (approx usando presión)
    const pressure = weatherData.main?.pressure || 1013;
    const altApprox = Math.round((1 - Math.pow(pressure / 1013.25, 0.190284)) * 145366.45 * 0.3048);

    const items = [];

    // Viento
    const vientoMargen = d.vientoMax - windKmh;
    if (windKmh > d.vientoMax) {
        items.push({ cls:'compat-bad',  icon:'🌬️', text: `Viento ${Math.round(windKmh)} km/h supera el límite del ${d.name} (${d.vientoMax} km/h). NO VOLAR.` });
    } else if (vientoMargen < 10) {
        items.push({ cls:'compat-warn', icon:'🌬️', text: `Viento ${Math.round(windKmh)} km/h cerca del límite (${d.vientoMax} km/h). Precaución.` });
    } else {
        items.push({ cls:'compat-ok',   icon:'✅', text: `Viento aceptable: ${Math.round(windKmh)} km/h de ${d.vientoMax} km/h máx.` });
    }

    // Temperatura
    if (temp < d.tempMin || temp > d.tempMax) {
        items.push({ cls:'compat-bad',  icon:'🌡️', text: `Temperatura fuera de rango operativo del ${d.name} (${d.tempMin}°C a ${d.tempMax}°C). Riesgo de daño.` });
    } else {
        items.push({ cls:'compat-ok',   icon:'✅', text: `Temperatura ${Math.round(temp)}°C dentro del rango operativo (${d.tempMin}°C–${d.tempMax}°C).` });
    }

    // Lluvia
    if (rain > 0 && !d.lluvia) {
        items.push({ cls:'compat-bad',  icon:'☔', text: `Lluvia detectada. El ${d.name} NO tiene protección al agua. Vuelo PROHIBIDO.` });
    } else if (rain === 0) {
        items.push({ cls:'compat-ok',   icon:'✅', text: `Sin lluvia. Condiciones seguras para electrónica.` });
    }

    // Humedad
    if (humidity > d.humMax) {
        items.push({ cls:'compat-warn', icon:'💧', text: `Humedad ${humidity}% supera el límite recomendado (${d.humMax}%). Riesgo de condensación.` });
    } else {
        items.push({ cls:'compat-ok',   icon:'✅', text: `Humedad ${humidity}% dentro del rango seguro (máx ${d.humMax}%).` });
    }

    // Altitud
    if (altApprox > d.altitud) {
        items.push({ cls:'compat-warn', icon:'🏔️', text: `Altitud estimada ~${altApprox} msnm puede afectar rendimiento de motores (límite ${d.altitud} msnm).` });
    } else {
        items.push({ cls:'compat-ok',   icon:'✅', text: `Altitud estimada ~${altApprox} msnm es adecuada (límite ${d.altitud} msnm).` });
    }

    // Autonomía reducida por viento/temp
    let reduccion = 0;
    if (windKmh > 20) reduccion += Math.round((windKmh - 20) * 0.7);
    if (temp < 10)    reduccion += Math.round((10 - temp) * 0.5);
    if (temp > 35)    reduccion += Math.round((temp - 35) * 0.8);
    const autonomiaEst = Math.max(0, Math.round(d.vuelo - reduccion));
    const pct = Math.min(100, Math.round((autonomiaEst / d.vuelo) * 100));
    const barColor = pct >= 70 ? '#4caf50' : pct >= 40 ? '#ff9800' : '#f44336';

    // Nota del dron
    items.push({ cls:'', icon:'ℹ️', text: d.nota });

    // Render
    titleEl.textContent = `📋 ${d.name} — Compatibilidad con las condiciones actuales`;
    bodyEl.innerHTML = items.map(i =>
        `<div class="compat-item"><span class="icon">${i.icon}</span><span class="${i.cls}">${i.text}</span></div>`
    ).join('') + `
        <div class="flight-time-bar-wrap">
            <div class="flight-time-label">⏱️ Autonomía estimada: <b>${autonomiaEst} min</b> de ${d.vuelo} min nominales</div>
            <div class="flight-time-bar-bg">
                <div class="flight-time-bar-fill" style="width:${pct}%; background:${barColor};"></div>
            </div>
        </div>
    `;
    panel.style.display = 'block';
}


const WEATHER_API_KEY = 'a1890f6dbce6efca09d3de1cf3def7c2';
const TIME_API_KEY = 'X3HMAKIHEN1B';

// Variables globales
let timeInterval = null;
let map = null;
let mapInitialized = false;

// Ciudades principales de Colombia para el mapa
const colombianCities = [
    { name: 'Bogotá', lat: 4.7110, lon: -74.0721, region: 'Andina' },
    { name: 'Medellín', lat: 6.2442, lon: -75.5812, region: 'Andina' },
    { name: 'Cali', lat: 3.4516, lon: -76.5320, region: 'Andina' },
    { name: 'Barranquilla', lat: 10.9639, lon: -74.7964, region: 'Caribe' },
    { name: 'Cartagena', lat: 10.3910, lon: -75.4794, region: 'Caribe' },
    { name: 'Santa Marta', lat: 11.2404, lon: -74.2110, region: 'Caribe' },
    { name: 'Bucaramanga', lat: 7.1193, lon: -73.1227, region: 'Andina' },
    { name: 'Pereira', lat: 4.8087, lon: -75.6906, region: 'Andina' },
    { name: 'Manizales', lat: 5.0689, lon: -75.5174, region: 'Andina' },
    { name: 'Cúcuta', lat: 7.8939, lon: -72.5078, region: 'Andina' },
    { name: 'Villavicencio', lat: 4.1427, lon: -73.6266, region: 'Llanos' },
    { name: 'Neiva', lat: 2.9305, lon: -75.3302, region: 'Andina' },
    { name: 'Popayán', lat: 2.4414, lon: -76.6062, region: 'Andina' },
    { name: 'Sincelejo', lat: 9.3047, lon: -75.3978, region: 'Caribe' },
    { name: 'Valledupar', lat: 10.4761, lon: -73.2508, region: 'Caribe' },
    { name: 'Riohacha', lat: 11.5444, lon: -72.9072, region: 'Caribe' },
    { name: 'Quibdó', lat: 5.6919, lon: -76.6583, region: 'Pacífica' },
    { name: 'Leticia', lat: -4.2153, lon: -69.9406, region: 'Amazonía' },
    { name: 'Armenia', lat: 4.5339, lon: -75.6811, region: 'Andina' },
    { name: 'Pasto', lat: 1.2136, lon: -77.2811, region: 'Andina' },
    { name: 'Montería', lat: 8.7491, lon: -75.8818, region: 'Caribe' }
];

// ==================== FUNCIONES PRINCIPALES ====================

// Mostrar mensaje de error
function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    errorElement.textContent = message;
    errorElement.classList.add('show');
    setTimeout(() => {
        errorElement.classList.remove('show');
    }, 4000);
}

// Evaluar condiciones para drones
function evaluateDroneConditions(weatherData) {
    const windSpeed = weatherData.wind?.speed ? weatherData.wind.speed * 3.6 : 0;
    const temp = weatherData.main?.temp || 20;
    const humidity = weatherData.main?.humidity || 70;
    const rain = weatherData.rain ? (weatherData.rain['1h'] || weatherData.rain['3h'] || 0) : 0;
    const clouds = weatherData.clouds?.all || 0;
    
    let score = 100;
    const warnings = [];
    
    // Evaluación de viento (factor más crítico)
    if (windSpeed > 30) {
        score -= 60;
        warnings.push({ type: 'critical', message: `⚠️ VIENTO EXTREMO (${Math.round(windSpeed)} km/h) - Vuelo NO seguro` });
    } else if (windSpeed > 25) {
        score -= 50;
        warnings.push({ type: 'critical', message: `🌬️ Viento muy fuerte (${Math.round(windSpeed)} km/h) - Riesgo alto de pérdida de control` });
    } else if (windSpeed > 20) {
        score -= 30;
        warnings.push({ type: 'warning', message: `🌬️ Viento fuerte (${Math.round(windSpeed)} km/h) - Vuelo con mucha precaución` });
    } else if (windSpeed > 15) {
        score -= 15;
        warnings.push({ type: 'warning', message: `🌊 Viento moderado (${Math.round(windSpeed)} km/h) - Precaución en maniobras` });
    } else if (windSpeed > 5) {
        warnings.push({ type: 'info', message: `🍃 Viento suave (${Math.round(windSpeed)} km/h) - Condiciones favorables` });
    } else {
        warnings.push({ type: 'info', message: `🎯 Viento calmo - Condiciones ideales para vuelo` });
    }
    
    // Evaluación de lluvia
    if (rain > 5) {
        score -= 50;
        warnings.push({ type: 'critical', message: `☔ LLUVIA INTENSA - Vuelo PROHIBIDO` });
    } else if (rain > 0) {
        score -= 35;
        warnings.push({ type: 'critical', message: `🌧️ Lluvia detectada - Riesgo de daño electrónico, NO volar` });
    }
    
    // Evaluación de temperatura
    if (temp > 40) {
        score -= 30;
        warnings.push({ type: 'critical', message: `🔥 Temperatura extrema (${Math.round(temp)}°C) - Riesgo de sobrecalentamiento de baterías` });
    } else if (temp > 35) {
        score -= 15;
        warnings.push({ type: 'warning', message: `🌡️ Temperatura alta (${Math.round(temp)}°C) - Monitorear temperatura de baterías` });
    } else if (temp < 0) {
        score -= 30;
        warnings.push({ type: 'critical', message: `❄️ Temperatura bajo cero - Riesgo de congelamiento y pérdida de batería` });
    } else if (temp < 5) {
        score -= 15;
        warnings.push({ type: 'warning', message: `🥶 Temperatura baja (${Math.round(temp)}°C) - Autonomía reducida` });
    }
    
    // Evaluación de humedad
    if (humidity > 85) {
        score -= 20;
        warnings.push({ type: 'warning', message: `💧 Humedad muy alta (${humidity}%) - Riesgo de condensación en electrónica` });
    } else if (humidity > 70) {
        score -= 10;
        warnings.push({ type: 'info', message: `💨 Humedad alta (${humidity}%) - Vuelo con precaución` });
    }
    
    // Evaluación de nubosidad/visibilidad
    if (clouds > 90) {
        score -= 15;
        warnings.push({ type: 'warning', message: `☁️ Cielos completamente nublados - Visibilidad muy reducida` });
    } else if (clouds > 70) {
        score -= 8;
        warnings.push({ type: 'info', message: `☁️ Mayormente nublado (${clouds}%) - Visibilidad limitada` });
    } else if (clouds > 40) {
        warnings.push({ type: 'info', message: `⛅ Parcialmente nublado (${clouds}%) - Visibilidad aceptable` });
    } else {
        warnings.push({ type: 'info', message: `☀️ Cielo despejado - Visibilidad óptima` });
    }
    
    score = Math.max(0, Math.min(100, score));
    
    let status, recommendation;
    if (score >= 80) {
        status = '✅ ÓPTIMO PARA VUELO';
        recommendation = 'Condiciones ideales para operaciones con drones. Vuelo seguro.';
    } else if (score >= 60) {
        status = '⚠️ CONDICIONES ACEPTABLES';
        recommendation = 'Vuelo posible con precaución. Monitorear condiciones en tiempo real.';
    } else if (score >= 40) {
        status = '⚠️ CONDICIONES MARGINALES';
        recommendation = 'Vuelo NO recomendado. Esperar mejora de condiciones climáticas.';
    } else {
        status = '🔴 NO APTO PARA VUELO';
        recommendation = 'Condiciones peligrosas. SUSPENDER operaciones hasta mejora del clima.';
    }
    
    return { score, status, recommendation, warnings };
}

// Actualizar evaluación de drones en UI
function updateDroneAssessment(weatherData) {
    const assessment = evaluateDroneConditions(weatherData);
    
    const scoreValue = document.getElementById('scoreValue');
    if (scoreValue) scoreValue.textContent = assessment.score;
    
    let color;
    if (assessment.score >= 80) color = '#4caf50';
    else if (assessment.score >= 60) color = '#ff9800';
    else color = '#f44336';
    
    const angle = (assessment.score / 100) * 360;
    const scoreCircle = document.getElementById('scoreCircle');
    if (scoreCircle) {
        scoreCircle.style.background = `conic-gradient(${color} 0deg ${angle}deg, #e0e0e0 ${angle}deg 360deg)`;
    }
    
    const assessmentStatus = document.getElementById('assessmentStatus');
    const assessmentRecommendation = document.getElementById('assessmentRecommendation');
    if (assessmentStatus) assessmentStatus.innerHTML = assessment.status;
    if (assessmentRecommendation) assessmentRecommendation.textContent = assessment.recommendation;
    
    const warningFlags = document.getElementById('warningFlags');
    if (warningFlags) {
        warningFlags.innerHTML = '';
        assessment.warnings.forEach(warning => {
            const flag = document.createElement('div');
            flag.className = `warning-flag ${warning.type}`;
            flag.innerHTML = warning.message;
            warningFlags.appendChild(flag);
        });
    }
}

// Función para actualizar la hora
function updateTime(timezone) {
    const timeElement = document.getElementById('localTime');
    
    if (timeInterval) clearInterval(timeInterval);
    
    if (timezone && timeElement) {
        const updateTimeDisplay = () => {
            try {
                const now = new Date();
                const timeOptions = {
                    timeZone: timezone,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true
                };
                const dateOptions = {
                    timeZone: timezone,
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                };
                
                const timeFormatter = new Intl.DateTimeFormat('es-ES', timeOptions);
                const dateFormatter = new Intl.DateTimeFormat('es-ES', dateOptions);
                
                const time = timeFormatter.format(now);
                const date = dateFormatter.format(now);
                
                timeElement.innerHTML = `${time}<span class="date">${date}</span>`;
            } catch (error) {
                console.error('Error actualizando hora:', error);
                if (timeElement) timeElement.innerHTML = 'Hora no disponible';
            }
        };
        
        updateTimeDisplay();
        timeInterval = setInterval(updateTimeDisplay, 1000);
    }
}

// Actualizar UI del clima
function updateWeatherUI(data) {
    const temperatureEl = document.getElementById('temperature');
    const weatherDescEl = document.getElementById('weatherDesc');
    const humidityEl = document.getElementById('humidity');
    const windSpeedEl = document.getElementById('windSpeed');
    const pressureEl = document.getElementById('pressure');
    const cloudsEl = document.getElementById('clouds');
    
    if (temperatureEl) temperatureEl.textContent = `${Math.round(data.main.temp)}°C`;
    if (weatherDescEl) weatherDescEl.textContent = data.weather[0].description;
    if (humidityEl) humidityEl.textContent = `${data.main.humidity}%`;
    if (windSpeedEl) windSpeedEl.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
    if (pressureEl) pressureEl.textContent = `${data.main.pressure} hPa`;
    if (cloudsEl) cloudsEl.textContent = `${data.clouds?.all || 0}%`;
    
    lastWeatherData = data;
    updateDroneAssessment(data);
    updateDroneCompatibility(data);
}

// ==================== MAPA DE COLOMBIA ====================

// Inicializar mapa de Colombia
function initColombiaMap() {
    const mapContainer = document.getElementById('colombiaMap');
    
    if (!mapContainer) {
        console.error('No se encontró el contenedor del mapa');
        return;
    }
    
    // Verificar que Leaflet está cargado
    if (typeof L === 'undefined') {
        console.error('Leaflet no está cargado. Esperando...');
        setTimeout(initColombiaMap, 500);
        return;
    }
    
    try {
        // Si ya existe el mapa, limpiarlo
        if (map) {
            map.remove();
            map = null;
        }
        
        // Crear nuevo mapa
        map = L.map('colombiaMap').setView([4.5709, -74.2973], 6);
        
        // Agregar capa de mapa
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 12,
            minZoom: 5
        }).addTo(map);
        
        // Forzar actualización del tamaño del mapa
        setTimeout(() => {
            if (map) map.invalidateSize();
        }, 200);
        
        // Agregar marcadores para cada ciudad
        colombianCities.forEach(city => {
            const marker = L.marker([city.lat, city.lon]).addTo(map);
            
            marker.on('click', () => {
                getWeatherData(city.name);
                const cityInput = document.getElementById('cityInput');
                if (cityInput) cityInput.value = city.name;
                showError(`📍 Cargando clima de ${city.name}...`);
            });
            
            // Cargar datos del clima para el marcador
            fetchWeatherForCityMarker(city.name, city.lat, city.lon, marker);
        });
        
        mapInitialized = true;
        console.log('✅ Mapa de Colombia inicializado correctamente');
        
    } catch (error) {
        console.error('Error inicializando mapa:', error);
        showError('Error al cargar el mapa. Actualiza la página.');
    }
}

// Obtener clima para marcador del mapa
async function fetchWeatherForCityMarker(cityName, lat, lon, marker) {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric&lang=es`,
            { signal: controller.signal }
        );
        clearTimeout(timeoutId);
        
        if (!response.ok) throw new Error('Error en API');
        
        const data = await response.json();
        const assessment = evaluateDroneConditions(data);
        
        let statusIcon, bgColor;
        if (assessment.score >= 80) {
            statusIcon = '🟢';
            bgColor = '#e8f5e9';
        } else if (assessment.score >= 60) {
            statusIcon = '🟡';
            bgColor = '#fff3e0';
        } else {
            statusIcon = '🔴';
            bgColor = '#ffebee';
        }
        
        const popupContent = `
            <div style="font-family: 'Segoe UI', sans-serif; min-width: 170px; padding: 5px;">
                <b style="font-size: 15px; color: #333;">📍 ${cityName}</b><br>
                <div style="margin: 8px 0; padding: 5px 0; border-top: 1px solid #eee; border-bottom: 1px solid #eee;">
                    🌡️ <b>${Math.round(data.main.temp)}°C</b> | 💧 ${data.main.humidity}%<br>
                    🌬️ ${Math.round(data.wind.speed * 3.6)} km/h | ☁️ ${data.clouds?.all || 0}%
                </div>
                <div style="background: ${bgColor}; padding: 6px 8px; border-radius: 8px; text-align: center;">
                    ${statusIcon} <b>Aptitud: ${assessment.score}%</b><br>
                    <small style="font-size: 11px;">${assessment.status}</small>
                </div>
                <button onclick="document.getElementById('cityInput').value='${cityName}'; searchLocation();" 
                        style="margin-top: 10px; width: 100%; padding: 6px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 12px; font-weight: bold;">
                    🔍 Ver detalles completos
                </button>
            </div>
        `;
        
        marker.bindPopup(popupContent);
        
    } catch (error) {
        console.error(`Error obteniendo clima para ${cityName}:`, error);
        const popupContent = `
            <div style="font-family: sans-serif; padding: 5px;">
                <b>📍 ${cityName}</b><br>
                <span style="color: #f44336;">⚠️ Datos no disponibles</span><br>
                <small>Verifica tu conexión</small>
            </div>
        `;
        marker.bindPopup(popupContent);
    }
}

// ==================== OBTENER DATOS DEL CLIMA ====================

// Función principal para obtener datos del clima
async function getWeatherData(city) {
    const weatherCard = document.querySelector('.weather-card');
    const errorElement = document.getElementById('errorMessage');
    
    if (weatherCard) weatherCard.classList.add('loading');
    
    const cityNameEl = document.getElementById('cityName');
    const temperatureEl = document.getElementById('temperature');
    const weatherDescEl = document.getElementById('weatherDesc');
    const humidityEl = document.getElementById('humidity');
    const windSpeedEl = document.getElementById('windSpeed');
    const pressureEl = document.getElementById('pressure');
    const cloudsEl = document.getElementById('clouds');
    
    if (cityNameEl) cityNameEl.textContent = '🔄 Buscando...';
    if (temperatureEl) temperatureEl.textContent = '--°C';
    if (weatherDescEl) weatherDescEl.textContent = 'Cargando información';
    if (humidityEl) humidityEl.textContent = '--%';
    if (windSpeedEl) windSpeedEl.textContent = '-- km/h';
    if (pressureEl) pressureEl.textContent = '-- hPa';
    if (cloudsEl) cloudsEl.textContent = '--%';
    if (errorElement) errorElement.classList.remove('show');
    
    try {
        const geoResponse = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${WEATHER_API_KEY}`);
        
        if (!geoResponse.ok) throw new Error('Error de conexión');
        
        const geoData = await geoResponse.json();
        
        if (geoData.length === 0) throw new Error(`No se encontró la ciudad "${city}"`);
        
        const { lat, lon, name, country } = geoData[0];
        
        const weatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric&lang=es`);
        
        if (!weatherResponse.ok) throw new Error('Error al obtener datos del clima');
        
        const weatherData = await weatherResponse.json();
        
        if (cityNameEl) cityNameEl.textContent = `${name}, ${country}`;
        updateWeatherUI(weatherData);
        
        // Obtener zona horaria
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const timezoneResponse = await fetch(
                `https://api.timezonedb.com/v2.1/get-time-zone?key=${TIME_API_KEY}&format=json&by=position&lat=${lat}&lng=${lon}`,
                { signal: controller.signal }
            );
            clearTimeout(timeoutId);
            
            if (timezoneResponse.ok) {
                const timezoneData = await timezoneResponse.json();
                if (timezoneData.status === 'OK') {
                    updateTime(timezoneData.zoneName);
                } else {
                    updateTime('America/Bogota');
                }
            } else {
                updateTime('America/Bogota');
            }
        } catch (e) {
            console.warn('Error obteniendo zona horaria, usando Bogotá por defecto');
            updateTime('America/Bogota');
        }
        
        if (weatherCard) weatherCard.classList.remove('loading');
        
    } catch (error) {
        console.error('Error:', error);
        if (weatherCard) weatherCard.classList.remove('loading');
        if (errorElement) {
            errorElement.textContent = error.message || 'Error al obtener los datos. Verifica el nombre de la ciudad.';
            errorElement.classList.add('show');
        }
        
        if (cityNameEl) cityNameEl.textContent = 'Error al cargar';
        if (temperatureEl) temperatureEl.textContent = '--°C';
        if (weatherDescEl) weatherDescEl.textContent = 'Intenta con otra ciudad';
    }
}

// Función para buscar ubicación
function searchLocation() {
    const input = document.getElementById('cityInput');
    const city = input?.value.trim();
    
    if (city) {
        getWeatherData(city);
        input.value = '';
    } else {
        showError('Por favor ingresa una ciudad o país');
    }
}

// Obtener clima por ubicación actual
async function getCurrentLocationWeather() {
    if (!navigator.geolocation) {
        showError('Tu navegador no soporta geolocalización');
        return;
    }
    
    showError('📍 Obteniendo tu ubicación...');
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
                const response = await fetch(
                    `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${WEATHER_API_KEY}&units=metric&lang=es`
                );
                const data = await response.json();
                
                const cityNameEl = document.getElementById('cityName');
                if (cityNameEl) cityNameEl.textContent = `${data.name}, ${data.sys.country}`;
                updateWeatherUI(data);
                
                try {
                    const timezoneResponse = await fetch(
                        `https://api.timezonedb.com/v2.1/get-time-zone?key=${TIME_API_KEY}&format=json&by=position&lat=${latitude}&lng=${longitude}`
                    );
                    const timezoneData = await timezoneResponse.json();
                    if (timezoneData.status === 'OK') {
                        updateTime(timezoneData.zoneName);
                    }
                } catch (e) {
                    updateTime('America/Bogota');
                }
                
                document.getElementById('errorMessage')?.classList.remove('show');
                
            } catch (error) {
                showError('Error obteniendo clima de tu ubicación');
            }
        },
        (error) => {
            let errorMsg = 'No se pudo obtener tu ubicación. ';
            if (error.code === 1) errorMsg += 'Por favor, permite el acceso a la ubicación.';
            else if (error.code === 2) errorMsg += 'Ubicación no disponible.';
            else errorMsg += 'Intenta nuevamente.';
            showError(errorMsg);
        }
    );
}

// ==================== INICIALIZACIÓN ====================

// Esperar a que todo esté cargado
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚁 DroneWeather Colombia - Iniciando...');
    
    // Renderizar selector de drones
    renderDroneGrid();
    
    // Esperar un momento para asegurar que Leaflet está cargado
    setTimeout(() => {
        initColombiaMap();
    }, 500);
    
    // Cargar datos de Bogotá por defecto
    getWeatherData('Bogotá');
    
    // Agregar evento de teclado
    const cityInput = document.getElementById('cityInput');
    if (cityInput) {
        cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') searchLocation();
        });
    }
    
    // Manejar reconexión
    window.addEventListener('online', () => {
        showError('📡 Conexión restablecida. Actualizando datos...');
        const currentCity = document.getElementById('cityName')?.textContent.split(',')[0];
        if (currentCity && currentCity !== 'Error al cargar' && currentCity !== '🔄 Buscando...') {
            getWeatherData(currentCity);
        } else {
            getWeatherData('Bogotá');
        }
    });
    
    window.addEventListener('offline', () => {
        showError('⚠️ Sin conexión a internet. Verifica tu red.');
    });
});

// Exponer funciones globalmente para que los botones HTML funcionen
window.searchLocation = searchLocation;
window.getCurrentLocationWeather = getCurrentLocationWeather;
window.getWeatherData = getWeatherData;
window.selectDrone = selectDrone;