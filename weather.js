const NAMANGAN = {
	latitude: 40.9983,
	longitude: 71.6726,
	timezone: "Asia/Tashkent"
};

const statusElement = document.getElementById("status");
const refreshButton = document.getElementById("refresh-button");
const currentIcon = document.getElementById("current-icon");
const currentCondition = document.getElementById("current-condition");
const currentTemperature = document.getElementById("current-temperature");
const feelsLike = document.getElementById("feels-like");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const precipitation = document.getElementById("precipitation");
const todayDate = document.getElementById("today-date");
const hourlyList = document.getElementById("hourly-list");
const forecastList = document.getElementById("forecast-list");
const daySchedule = document.getElementById("day-schedule");
const dayScheduleTitle = document.getElementById("day-schedule-title");
const scheduleList = document.getElementById("schedule-list");
const scheduleClose = document.getElementById("schedule-close");
const temperatureChart = document.getElementById("temperature-chart");
const weatherBackground = document.getElementById("weather-background");
const svgNamespace = "http://www.w3.org/2000/svg";
const backgroundPhotos = {
	"winter-clear": ["photo-1454496522488-7a8e488e8606", "photo-1511497584788-876760111969", "photo-1470770841072-f978cf4d019e"],
	"winter-windy": ["photo-1517299321609-52687d1bc55a", "photo-1454496522488-7a8e488e8606", "photo-1519681393784-d120267933ba"],
	"winter-snow": ["photo-1517299321609-52687d1bc55a", "photo-1454496522488-7a8e488e8606", "photo-1519681393784-d120267933ba"],
	"winter-cloudy": ["photo-1470071459604-3b5ec3a7fe05", "photo-1473448912268-2022ce9509d8", "photo-1448375240586-882707db888b"],
	"spring-midday": ["photo-1490750967868-88aa4486c946", "photo-1441974231531-c6227db76b6e", "photo-1473448912268-2022ce9509d8"],
	"spring-windy": ["photo-1490750967868-88aa4486c946", "photo-1511497584788-876760111969", "photo-1441974231531-c6227db76b6e"],
	"spring-cloudy": ["photo-1473448912268-2022ce9509d8", "photo-1448375240586-882707db888b", "photo-1470071459604-3b5ec3a7fe05"],
	"autumn-clear": ["photo-1507371341162-763b5e419408", "photo-1470252649378-9c29740c9fa8", "photo-1500382017468-9049fed747ef"],
	"autumn-windy": ["photo-1507371341162-763b5e419408", "photo-1470252649378-9c29740c9fa8", "photo-1441974231531-c6227db76b6e"],
	"summer-clear": ["photo-1500382017468-9049fed747ef", "photo-1470770841072-f978cf4d019e", "photo-1441974231531-c6227db76b6e"],
	"summer-windy": ["photo-1470770841072-f978cf4d019e", "photo-1500530855697-b586d89ba3ee", "photo-1441974231531-c6227db76b6e"],
	"cloudy": ["photo-1470071459604-3b5ec3a7fe05", "photo-1473448912268-2022ce9509d8", "photo-1448375240586-882707db888b"],
	"rainy": ["photo-1448375240586-882707db888b", "photo-1470071459604-3b5ec3a7fe05", "photo-1470770841072-f978cf4d019e"]
};

const backgroundLayers = [
	document.getElementById("weather-photo-one"),
	document.getElementById("weather-photo-two")
];
let activeBackgroundLayer = 0;
let activeBackgroundScene = "";
let activeBackgroundPhotos = [];
let backgroundPhotoIndex = 0;
let latestCurrentWeather = null;

function getBackgroundScene(current) {
	const month = Number(current.time.slice(5, 7));
	const hour = Number(current.time.slice(11, 13));
	const isWinter = month === 12 || month <= 2;
	const isSpringDay = month >= 3 && month <= 5 && hour >= 10 && hour < 17;
	const isAutumn = month >= 9 && month <= 11;
	const isRainy = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(current.weather_code);
	const isSnowy = [71, 73, 75, 77, 85, 86].includes(current.weather_code);
	const isCloudy = [2, 3, 45, 48].includes(current.weather_code);
	const isWindy = current.wind_speed_10m >= (isWinter ? 14 : 20);

	let key;
	if (isSnowy) key = "winter-snow";
	else if (isRainy) key = "rainy";
	else if (isSpringDay) key = isWindy ? "spring-windy" : "spring-midday";
	else if (isWinter) key = isWindy ? "winter-windy" : isCloudy ? "winter-cloudy" : "winter-clear";
	else if (isAutumn) key = isWindy ? "autumn-windy" : "autumn-clear";
	else if (isCloudy) key = month >= 3 && month <= 5 ? "spring-cloudy" : "cloudy";
	else key = month >= 6 && month <= 8
		? isWindy ? "summer-windy" : "summer-clear"
		: isWindy ? "spring-windy" : "spring-midday";

	return {
		key,
		photos: backgroundPhotos[key],
		windy: isWindy,
		rainy: isRainy,
		snowy: isSnowy
	};
}

function showBackgroundPhoto(photoId) {
	const nextLayerIndex = 1 - activeBackgroundLayer;
	const nextLayer = backgroundLayers[nextLayerIndex];
	const currentLayer = backgroundLayers[activeBackgroundLayer];
	const imageUrl = `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1920&q=70`;

	if (nextLayer.dataset.photo === photoId && nextLayer.complete && nextLayer.naturalWidth > 0) {
		nextLayer.classList.add("visible");
		currentLayer.classList.remove("visible");
		activeBackgroundLayer = nextLayerIndex;
		return;
	}

	nextLayer.onload = () => {
		nextLayer.classList.add("visible");
		currentLayer.classList.remove("visible");
		activeBackgroundLayer = nextLayerIndex;
	};
	nextLayer.onerror = () => {
		console.error(`Unable to load weather background photo: ${photoId}`);
	};
	nextLayer.dataset.photo = photoId;
	nextLayer.src = imageUrl;
}

function updateWeatherBackground(current, advance = false) {
	const scene = getBackgroundScene(current);
	if (scene.key !== activeBackgroundScene) {
		activeBackgroundScene = scene.key;
		activeBackgroundPhotos = scene.photos;
		backgroundPhotoIndex = 0;
	} else if (advance) {
		backgroundPhotoIndex = (backgroundPhotoIndex + 1) % activeBackgroundPhotos.length;
	}

	weatherBackground.classList.toggle("is-windy", scene.windy);
	weatherBackground.classList.toggle("is-rainy", scene.rainy);
	weatherBackground.classList.toggle("is-snowy", scene.snowy);
	showBackgroundPhoto(activeBackgroundPhotos[backgroundPhotoIndex]);
}

function createSvgElement(tagName, attributes = {}) {
	const element = document.createElementNS(svgNamespace, tagName);
	Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
	return element;
}

function appendChartText(parent, text, attributes) {
	const label = createSvgElement("text", attributes);
	label.textContent = text;
	parent.append(label);
}

const weatherCodes = {
	0: ["Clear sky", "☀️"],
	1: ["Mostly clear", "🌤️"],
	2: ["Partly cloudy", "⛅"],
	3: ["Overcast", "☁️"],
	45: ["Fog", "🌫️"],
	48: ["Rime fog", "🌫️"],
	51: ["Light drizzle", "🌦️"],
	53: ["Drizzle", "🌦️"],
	55: ["Heavy drizzle", "🌧️"],
	56: ["Freezing drizzle", "🌧️"],
	57: ["Freezing drizzle", "🌧️"],
	61: ["Light rain", "🌦️"],
	63: ["Rain", "🌧️"],
	65: ["Heavy rain", "🌧️"],
	66: ["Freezing rain", "🌧️"],
	67: ["Freezing rain", "🌧️"],
	71: ["Light snow", "🌨️"],
	73: ["Snow", "🌨️"],
	75: ["Heavy snow", "❄️"],
	77: ["Snow grains", "🌨️"],
	80: ["Rain showers", "🌦️"],
	81: ["Rain showers", "🌦️"],
	82: ["Heavy showers", "⛈️"],
	85: ["Snow showers", "🌨️"],
	86: ["Heavy snow showers", "❄️"],
	95: ["Thunderstorm", "⛈️"],
	96: ["Thunderstorm", "⛈️"],
	99: ["Severe thunderstorm", "⛈️"]
};

function getWeather(code) {
	return weatherCodes[code] || ["Mixed conditions", "🌤️"];
}

function formatTime(isoTime) {
	const date = new Date(isoTime);
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		hour12: true,
		timeZone: NAMANGAN.timezone
	}).format(date);
}

function formatDay(isoDate, short = false) {
	const date = new Date(`${isoDate}T12:00:00`);
	return new Intl.DateTimeFormat("en-US", {
		weekday: short ? "short" : "long",
		timeZone: NAMANGAN.timezone
	}).format(date);
}

async function loadWeather() {
	refreshButton.classList.add("loading");
	statusElement.classList.remove("error");
	statusElement.textContent = "Refreshing live weather...";

	const params = new URLSearchParams({
		latitude: NAMANGAN.latitude,
		longitude: NAMANGAN.longitude,
		current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
		hourly: "temperature_2m,relative_humidity_2m,precipitation_probability,weather_code",
		daily: "weather_code,temperature_2m_max,temperature_2m_min",
		timezone: NAMANGAN.timezone,
		forecast_days: "7"
	});

	try {
		const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
		if (!response.ok) throw new Error(`Weather service returned ${response.status}`);

		const data = await response.json();
		renderCurrent(data);
		renderHourly(data);
		renderForecast(data);

		const now = new Intl.DateTimeFormat("en-US", {
			hour: "numeric",
			minute: "2-digit",
			timeZone: NAMANGAN.timezone
		}).format(new Date());
		statusElement.textContent = `Updated ${now} local time`;
	} catch (error) {
		statusElement.classList.add("error");
		statusElement.textContent = "Could not load live weather. Check your connection and try again.";
		console.error(error);
	} finally {
		refreshButton.classList.remove("loading");
	}
}

function renderCurrent(data) {
	const current = data.current;
	const [condition, icon] = getWeather(current.weather_code);

	latestCurrentWeather = current;
	updateWeatherBackground(current);
	currentIcon.textContent = icon;
	currentCondition.textContent = condition;
	currentTemperature.textContent = Math.round(current.temperature_2m);
	feelsLike.textContent = `${Math.round(current.apparent_temperature)}°`;
	humidity.textContent = `${current.relative_humidity_2m}%`;
	wind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
	precipitation.textContent = `${current.precipitation} mm`;

	const date = new Intl.DateTimeFormat("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		timeZone: NAMANGAN.timezone
	}).format(new Date(`${data.current.time}:00`));
	todayDate.textContent = date;
}

function renderHourly(data) {
	hourlyList.replaceChildren();
	const nowHour = data.current.time.slice(0, 13);
	let startIndex = data.hourly.time.findIndex(time => time.slice(0, 13) >= nowHour);
	if (startIndex < 0) startIndex = 0;

	for (let offset = 0; offset < 8; offset += 1) {
		const index = startIndex + offset;
		if (index >= data.hourly.time.length) break;

		const [, icon] = getWeather(data.hourly.weather_code[index]);
		const item = document.createElement("article");
		item.className = "hourly-item";
		item.innerHTML = `
			<span class="hourly-time">${offset === 0 ? "Now" : formatTime(data.hourly.time[index])}</span>
			<span class="hourly-icon" aria-hidden="true">${icon}</span>
			<strong class="hourly-temperature">${Math.round(data.hourly.temperature_2m[index])}°</strong>
			<span class="hourly-rain">${data.hourly.relative_humidity_2m[index]}% humidity</span>
		`;
		hourlyList.append(item);
	}
}

function renderForecast(data) {
	forecastList.replaceChildren();

	data.daily.time.forEach((date, index) => {
		const [condition, icon] = getWeather(data.daily.weather_code[index]);
		const row = document.createElement("button");
		row.className = "forecast-row";
		row.type = "button";
		row.setAttribute("aria-label", `Show hourly schedule for ${index === 0 ? "today" : formatDay(date, false)}`);
		row.setAttribute("aria-expanded", "false");
		row.innerHTML = `
			<span class="forecast-day">${index === 0 ? "Today" : formatDay(date, true)}</span>
			<span class="forecast-icon" aria-hidden="true">${icon}</span>
			<span class="forecast-condition">${condition}</span>
			<strong class="forecast-temperatures">${Math.round(data.daily.temperature_2m_max[index])}° <span>${Math.round(data.daily.temperature_2m_min[index])}°</span></strong>
		`;
		row.addEventListener("click", () => showDaySchedule(data, date, index, row));
		forecastList.append(row);
	});
}

function showDaySchedule(data, date, dayIndex, selectedRow) {
	scheduleList.replaceChildren();
	temperatureChart.replaceChildren();

	document.querySelectorAll(".forecast-row").forEach(row => {
		row.classList.remove("active");
		row.setAttribute("aria-expanded", "false");
	});
	selectedRow.classList.add("active");
	selectedRow.setAttribute("aria-expanded", "true");

	dayScheduleTitle.textContent = dayIndex === 0
		? "Today's hourly schedule"
		: `${formatDay(date, false)} hourly schedule`;

	const hours = data.hourly.time
		.map((time, index) => ({ time, index }))
		.filter(item => item.time.startsWith(date));

	if (!hours.length) {
		appendChartText(temperatureChart, "Hourly forecast is not available for this day.", {
			x: "50%",
			y: "50%",
			"dominant-baseline": "middle",
			"text-anchor": "middle",
			class: "chart-axis-label"
		});
	} else {
		renderTemperatureChart(data, hours, date);
		hours.forEach(({ time, index }) => {
			const [, icon] = getWeather(data.hourly.weather_code[index]);
			const hour = document.createElement("article");
			hour.className = "schedule-hour";
			hour.innerHTML = `
				<span class="schedule-time">${formatTime(time)}</span>
				<span class="schedule-icon" aria-hidden="true">${icon}</span>
				<strong class="schedule-temperature">${Math.round(data.hourly.temperature_2m[index])}°C</strong>
				<span class="schedule-humidity">${data.hourly.relative_humidity_2m[index]}% humidity</span>
			`;
			scheduleList.append(hour);
		});
	}

	daySchedule.hidden = false;
	daySchedule.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderTemperatureChart(data, hours, date) {
	const temperatures = hours.map(({ index }) => data.hourly.temperature_2m[index]);
	const minimum = Math.floor(Math.min(...temperatures) - 1);
	const maximum = Math.ceil(Math.max(...temperatures) + 1);
	const left = 64;
	const right = 940;
	const top = 24;
	const bottom = 216;
	const xPosition = index => left + (hours.length === 1 ? 0 : (right - left) * index / (hours.length - 1));
	const yPosition = value => bottom - (value - minimum) / (maximum - minimum) * (bottom - top);

	temperatureChart.setAttribute(
		"aria-label",
		`Hourly temperature in degrees Celsius for ${formatDay(date, false)}`
	);

	const defs = createSvgElement("defs");
	const gradient = createSvgElement("linearGradient", {
		id: "temperature-area",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	});
	gradient.append(
		createSvgElement("stop", { offset: "0%", "stop-color": "#237566", "stop-opacity": ".22" }),
		createSvgElement("stop", { offset: "100%", "stop-color": "#237566", "stop-opacity": "0" })
	);
	defs.append(gradient);
	temperatureChart.append(defs);

	for (let tick = 0; tick <= 4; tick += 1) {
		const value = maximum - (maximum - minimum) * tick / 4;
		const y = yPosition(value);
		temperatureChart.append(createSvgElement("line", {
			x1: left,
			y1: y,
			x2: right,
			y2: y,
			class: "chart-grid-line"
		}));
		appendChartText(temperatureChart, `${Math.round(value)}°`, {
			x: left - 12,
			y: y + 4,
			"text-anchor": "end",
			class: "chart-axis-label"
		});
	}

	const pointCoordinates = temperatures.map((value, index) => [xPosition(index), yPosition(value)]);
	const points = pointCoordinates.map(([x, y]) => `${x},${y}`).join(" ");
	const areaPath = `M${pointCoordinates[0][0]},${bottom} ${pointCoordinates.map(([x, y]) => `L${x},${y}`).join(" ")} L${pointCoordinates[pointCoordinates.length - 1][0]},${bottom} Z`;
	temperatureChart.append(
		createSvgElement("path", { d: areaPath, class: "chart-temperature-area" }),
		createSvgElement("polyline", { points, class: "chart-temperature-line" })
	);

	hours.forEach(({ time, index }, pointIndex) => {
		const circle = createSvgElement("circle", {
			cx: xPosition(pointIndex),
			cy: yPosition(temperatures[pointIndex]),
			r: pointIndex % 4 === 0 || pointIndex === hours.length - 1 ? 5 : 3,
			class: "chart-temperature-point"
		});
		const title = createSvgElement("title");
		title.textContent = `${formatTime(time)}: ${Math.round(temperatures[pointIndex])}°C`;
		circle.append(title);
		temperatureChart.append(circle);

		if (pointIndex % 4 === 0 || pointIndex === hours.length - 1) {
			appendChartText(temperatureChart, formatTime(time), {
				x: xPosition(pointIndex),
				y: bottom + 30,
				"text-anchor": "middle",
				class: "chart-time-label"
			});
		}
	});
}

scheduleClose.addEventListener("click", () => {
	daySchedule.hidden = true;
	document.querySelectorAll(".forecast-row").forEach(row => {
		row.classList.remove("active");
		row.setAttribute("aria-expanded", "false");
	});
});

refreshButton.addEventListener("click", loadWeather);
window.setInterval(() => {
	if (latestCurrentWeather) updateWeatherBackground(latestCurrentWeather, true);
}, 60000);
loadWeather();
