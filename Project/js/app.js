class WeatherApp {
    constructor() {
        this.currentUnit = 'celsius';
        this.currentLocation = null;
        this.currentWeatherData = null;
        this.currentTheme = 'default';
        this.isLoading = false;
        
        this.elements = {
            loadingScreen: document.getElementById('loading-screen'),
            app: document.getElementById('app'),
            
            searchInput: document.getElementById('search-input'),
            searchBtn: document.getElementById('search-btn'),
            locationBtn: document.getElementById('location-btn'),
            searchHistory: document.getElementById('search-history'),
            historyList: document.getElementById('history-list'),
            clearHistoryBtn: document.getElementById('clear-history'),
            
            celsiusBtn: document.getElementById('celsius-btn'),
            fahrenheitBtn: document.getElementById('fahrenheit-btn'),
            kelvinBtn: document.getElementById('kelvin-btn'),
            
            favoritesBtn: document.getElementById('favorites-btn'),
            favoritesSidebar: document.getElementById('favorites-sidebar'),
            favoritesList: document.getElementById('favorites-list'),
            favoritesOverlay: document.getElementById('favorites-overlay'),
            closeFavorites: document.getElementById('close-favorites'),
            
            currentLocation: document.getElementById('current-location'),
            currentDate: document.getElementById('current-date'),
            currentIcon: document.getElementById('current-icon'),
            currentTemp: document.getElementById('current-temp'),
            currentDescription: document.getElementById('current-description'),
            feelsLike: document.getElementById('feels-like'),
            humidity: document.getElementById('humidity'),
            windSpeed: document.getElementById('wind-speed'),
            pressure: document.getElementById('pressure'),
            sunrise: document.getElementById('sunrise'),
            sunset: document.getElementById('sunset'),
            visibility: document.getElementById('visibility'),
            windDirection: document.getElementById('wind-direction'),
            cloudiness: document.getElementById('cloudiness'),
            dewPoint: document.getElementById('dew-point'),
            
            hourlyList: document.getElementById('hourly-list'),
            dailyList: document.getElementById('daily-list'),
            
            chartSection: document.getElementById('chart-section'),
            weatherChart: document.getElementById('weather-chart'),
            chart24h: document.getElementById('chart-24h'),
            chart7d: document.getElementById('chart-7d'),
            downloadChart: document.getElementById('download-chart'),
            
            errorModal: document.getElementById('error-modal'),
            errorMessage: document.getElementById('error-message'),
            closeError: document.getElementById('close-error')
        };
        
        this.init();
    }

    async init() {
        try {
            this.bindEventListeners();
            
            if (window.chartService) {
                window.chartService.initChart('weather-chart');
            }
            
            setTimeout(() => {
                this.hideLoadingScreen();
                console.log('Weather app initialized successfully');
            }, 1000);
            
        } catch (error) {
            console.error('App initialization failed:', error);
            this.showError('App initialization failed, please refresh the page');
            this.hideLoadingScreen();
        }
    }

    bindEventListeners() {
        this.elements.searchBtn.addEventListener('click', () => this.handleSearch());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        this.elements.searchInput.addEventListener('input', (e) => {
            this.handleSearchInput(e.target.value);
        });
        
        this.elements.locationBtn.addEventListener('click', () => {
            // 检测移动设备并添加提示
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            if (isMobile) {
                // 移动设备显示特殊提示
                this.showError('GPS location is not available on mobile devices due to browser security restrictions. Please use the search function instead to find your city.');
                return;
            }
            this.handleLocationClick();
        });
        
        // 为移动设备添加GPS按钮的视觉提示
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile) {
            this.elements.locationBtn.style.opacity = '0.6';
            this.elements.locationBtn.style.cursor = 'not-allowed';
            this.elements.locationBtn.title = 'GPS not available on mobile - Use search instead';
        }
        
        // 历史记录点击事件
        this.elements.historyList.addEventListener('click', (e) => {
            const historyItem = e.target.closest('.history-item');
            if (historyItem) {
                const cityName = historyItem.dataset.city;
                this.elements.searchInput.value = cityName;
                this.handleSearch();
            }
        });
        
        // 清除历史记录事件
        this.elements.clearHistoryBtn.addEventListener('click', () => {
            this.clearSearchHistory();
        });
        
        
        this.elements.celsiusBtn.addEventListener('click', () => this.changeUnit('celsius'));
        this.elements.fahrenheitBtn.addEventListener('click', () => this.changeUnit('fahrenheit'));
        this.elements.kelvinBtn.addEventListener('click', () => this.changeUnit('kelvin'));
        
        this.elements.favoritesBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.currentLocation) {
                this.toggleFavorite();
            } else {
                this.toggleFavorites();
            }
        });
        
        // 添加右键点击打开收藏列表的功能
        this.elements.favoritesBtn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleFavorites();
        });
        this.elements.closeFavorites.addEventListener('click', () => this.closeFavorites());
        this.elements.favoritesOverlay.addEventListener('click', () => this.closeFavorites());
        
        this.elements.chart24h.addEventListener('click', () => this.showHourlyChart());
        this.elements.chart7d.addEventListener('click', () => this.showDailyChart());
        this.elements.downloadChart.addEventListener('click', () => this.downloadChart());
        
        this.elements.closeError.addEventListener('click', () => this.closeError());
        this.elements.errorModal.addEventListener('click', (e) => {
            if (e.target === this.elements.errorModal) {
                this.closeError();
            }
        });
        
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
        
        window.addEventListener('resize', () => this.handleResize());
        
        document.addEventListener('visibilitychange', () => this.handleVisibilityChange());
    }

    async handleSearch() {
        const query = this.elements.searchInput.value.trim();
        
        if (!query) {
            this.showError('Please enter a city name to search');
            return;
        }
        
        try {
            this.setLoading(true);
            
            const cities = await window.weatherAPI.searchCities(query);
            
            if (cities.length === 0) {
                this.showError('No matching cities found, please try a different name');
                return;
            }
            
            // 智能选择最佳城市结果
            let selectedCity = cities[0]; // 默认选择第一个结果
            
            // 改进的城市选择逻辑
            const queryLower = query.toLowerCase();
            
            // 1. 首先尝试精确匹配城市名
            const exactMatches = cities.filter(city => 
                city.name.toLowerCase() === queryLower
            );
            
            if (exactMatches.length > 0) {
                // 在精确匹配中，优先选择没有state的（主城市）
                const primaryCity = exactMatches.find(city => !city.state);
                if (primaryCity) {
                    selectedCity = primaryCity;
                } else {
                    selectedCity = exactMatches[0];
                }
            } else {
                // 2. 如果没有精确匹配，尝试部分匹配
                const partialMatches = cities.filter(city => 
                    city.name.toLowerCase().includes(queryLower) || 
                    queryLower.includes(city.name.toLowerCase())
                );
                
                if (partialMatches.length > 0) {
                    // 在部分匹配中，优先选择没有state的
                    const primaryCity = partialMatches.find(city => !city.state);
                    if (primaryCity) {
                        selectedCity = primaryCity;
                    } else {
                        selectedCity = partialMatches[0];
                    }
                }
            }
            
            // 添加到搜索历史
            this.addToSearchHistory(selectedCity.name, selectedCity);
            
            await this.loadWeatherForLocation(selectedCity);
            
            window.locationService.addToRecentSearches(selectedCity);
            
            this.elements.searchInput.value = '';
            
        } catch (error) {
            console.error('Search failed:', error);
            this.showError('Search failed, please check your network connection');
        } finally {
            this.setLoading(false);
        }
    }

    async handleSearchInput(query) {
        if (query.length < 2) return;
        
        try {
            const suggestions = await window.weatherAPI.searchCities(query);
            console.log('Search suggestions:', suggestions);
        } catch (error) {
            console.error('Failed to get search suggestions:', error);
        }
    }

    async handleLocationClick() {
        // 检测是否为移动设备
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        try {
            this.setLoading(true);
            
            // 添加超时处理
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('Location request timed out. Please try again.')), 10000);
            });
            
            const position = await Promise.race([
                window.locationService.getCurrentPosition(),
                timeoutPromise
            ]);
            
            const locationInfo = await window.locationService.reverseGeocode(position.lat, position.lon);
            
            await this.loadWeatherForLocation({
                ...locationInfo,
                lat: position.lat,
                lon: position.lon
            });
            
        } catch (error) {
            console.error('Failed to get location:', error);
            
            // 提供更友好的错误信息
            let errorMessage = 'Failed to get location. ';
            
            if (isMobile) {
                // 移动设备特殊提示
                errorMessage = 'GPS location is not available on mobile devices due to browser security restrictions. ';
                errorMessage += 'Please use the search function instead to find your city.';
            } else if (error.message.includes('timeout')) {
                errorMessage += 'Location request timed out. Please try again.';
            } else if (error.message.includes('denied')) {
                errorMessage += 'Location access denied. Please allow location access and try again.';
            } else if (error.message.includes('unavailable')) {
                errorMessage += 'Location unavailable. Please try again later.';
            } else {
                errorMessage += 'Please check your internet connection and try again.';
            }
            
            this.showError(errorMessage);
        } finally {
            this.setLoading(false);
        }
    }

    async loadWeatherForLocation(location) {
        try {
            this.setLoading(true);
            this.currentLocation = location;
            
            window.locationService.saveLocationToStorage(location);
            
            const [currentWeather, hourlyForecast, dailyForecast] = await Promise.all([
                window.weatherAPI.getCurrentWeather(location.lat, location.lon, this.currentUnit),
                window.weatherAPI.getHourlyForecast(location.lat, location.lon, this.currentUnit),
                window.weatherAPI.getDailyForecast(location.lat, location.lon, this.currentUnit)
            ]);
            
            this.currentWeatherData = {
                current: currentWeather,
                hourly: hourlyForecast,
                daily: dailyForecast
            };
            
            this.updateCurrentWeather();
            this.updateHourlyForecast();
            this.updateDailyForecast();
            this.updateTheme();
            
            this.showHourlyChart();
            
            this.updateFavoriteButton();
            
            // 显示搜索历史
            this.updateHistoryDisplay();
            
        } catch (error) {
            console.error('Failed to load weather data:', error);
            this.showError('Failed to load weather data, please check your network connection');
        } finally {
            this.setLoading(false);
        }
    }

    updateCurrentWeather() {
        if (!this.currentWeatherData || !this.currentWeatherData.current) return;
        
        const weather = this.currentWeatherData.current;
        
        // 使用搜索时选择的城市信息，而不是API返回的location
        const location = this.currentLocation;
        const displayName = location.state 
            ? `${location.name}, ${location.state}, ${location.country}`
            : `${location.name}, ${location.country}`;
        
        this.elements.currentLocation.textContent = displayName;
        this.elements.currentDate.textContent = new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        this.elements.currentIcon.src = `assets/icons/${weather.icon}.svg`;
        this.elements.currentIcon.alt = weather.description;
        this.elements.currentTemp.textContent = weather.temperature;
        this.elements.currentDescription.textContent = weather.description;
        
        this.elements.feelsLike.textContent = `${weather.feelsLike}${this.getUnitSymbol()}`;
        this.elements.humidity.textContent = `${weather.humidity}%`;
        this.elements.windSpeed.textContent = `${weather.windSpeed} m/s`;
        this.elements.pressure.textContent = `${weather.pressure} hPa`;
        
        // 显示日出日落时间
        if (weather.sunrise && weather.sunset) {
            const sunriseTime = new Date(weather.sunrise).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
            const sunsetTime = new Date(weather.sunset).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
            
            this.elements.sunrise.textContent = sunriseTime;
            this.elements.sunset.textContent = sunsetTime;
        }
        
        // 显示扩展天气信息
        this.elements.visibility.textContent = weather.visibility ? `${weather.visibility} km` : '-- km';
        
        // 风向 - 将角度转换为方向
        if (weather.windDirection !== null && weather.windDirection !== undefined) {
            const direction = this.getWindDirection(weather.windDirection);
            this.elements.windDirection.textContent = direction;
        } else {
            this.elements.windDirection.textContent = '--';
        }
        
        // 云量
        this.elements.cloudiness.textContent = weather.cloudiness ? `${weather.cloudiness}%` : '--%';
        
        // 露点温度
        if (weather.dewPoint !== null && weather.dewPoint !== undefined) {
            this.elements.dewPoint.textContent = `${weather.dewPoint}${this.getUnitSymbol()}`;
        } else {
            // 简单的露点估算公式
            const temp = parseFloat(weather.temperature);
            const humidity = weather.humidity;
            if (temp && humidity) {
                const dewPoint = temp - ((100 - humidity) / 5);
                this.elements.dewPoint.textContent = `${Math.round(dewPoint)}${this.getUnitSymbol()}`;
            } else {
                this.elements.dewPoint.textContent = `--${this.getUnitSymbol()}`;
            }
        }
    }

    updateHourlyForecast() {
        if (!this.currentWeatherData || !this.currentWeatherData.hourly) return;
        
        const hourlyData = this.currentWeatherData.hourly.hourly || [];
        this.elements.hourlyList.innerHTML = '';
        
        hourlyData.slice(0, 24).forEach(hour => {
            const hourElement = document.createElement('div');
            hourElement.className = 'hourly-item';
            
            const time = new Date(hour.time);
            const timeStr = time.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            hourElement.innerHTML = `
                <div class="hourly-time">${timeStr}</div>
                <img src="assets/icons/${hour.icon}.svg" alt="${hour.description}" class="hourly-icon">
                <div class="hourly-temp">${hour.temperature}${this.getUnitSymbol()}</div>
            `;
            
            this.elements.hourlyList.appendChild(hourElement);
        });
    }

    updateDailyForecast() {
        if (!this.currentWeatherData || !this.currentWeatherData.daily) return;
        
        const dailyData = this.currentWeatherData.daily.daily || [];
        this.elements.dailyList.innerHTML = '';
        
        dailyData.slice(0, 7).forEach((day, index) => {
            const dayElement = document.createElement('div');
            dayElement.className = 'daily-item';
            
            const date = new Date(day.date);
            const dayName = index === 0 ? 'Today' : 
                           index === 1 ? 'Tomorrow' : 
                           date.toLocaleDateString('en-US', { weekday: 'short' });
            
            dayElement.innerHTML = `
                <div class="daily-day">${dayName}</div>
                <div class="daily-weather">
                    <img src="assets/icons/${day.icon}.svg" alt="${day.description}" class="daily-icon">
                    <span class="daily-description">${day.description}</span>
                </div>
                <div class="daily-temps">
                    <div class="temp-item">
                        <span class="temp-label">High</span>
                        <span class="daily-temp-high">${day.tempHigh}${this.getUnitSymbol()}</span>
                    </div>
                    <div class="temp-item">
                        <span class="temp-label">Low</span>
                        <span class="daily-temp-low">${day.tempLow}${this.getUnitSymbol()}</span>
                    </div>
                </div>
            `;
            
            this.elements.dailyList.appendChild(dayElement);
        });
    }

    updateTheme() {
        if (!this.currentWeatherData || !this.currentWeatherData.current) {
            console.log('No weather data available for theme update');
            return;
        }
        
        const weather = this.currentWeatherData.current;
        const hour = new Date().getHours();
        
        
        // 移除所有主题类
        document.body.classList.remove(
            'weather-theme-sunny',
            'weather-theme-cloudy',
            'weather-theme-rainy',
            'weather-theme-snowy',
            'weather-theme-foggy',
            'weather-theme-night',
            'weather-theme-hot',
            'weather-theme-cold',
            'weather-theme-stormy',
            'time-theme-day',
            'time-theme-night'
        );
        
        // 1. 应用时间主题（白天/黑夜）- 根据搜索城市的当地时间判断
        let timeThemeClass = '';
        
        // 获取搜索城市的当地时间
        const cityHour = this.getCityLocalHour(weather.timestamp);
        
        // 使用日出日落时间更准确地判断白天黑夜
        const isDaytime = this.isDaytime(weather.timestamp, weather.sunrise, weather.sunset);
        
        if (isDaytime) {
            timeThemeClass = 'time-theme-day';
        } else {
            timeThemeClass = 'time-theme-night';
        }
        document.body.classList.add(timeThemeClass);
        console.log('City local hour:', cityHour, 'Applied time theme:', timeThemeClass);
        
        // 2. 应用天气主题 - 影响天气信息框背景
        let weatherThemeClass = '';
        const description = weather.description.toLowerCase();
        const temp = weather.temperature;
        
        if (description.includes('storm') || description.includes('thunder')) {
            weatherThemeClass = 'weather-theme-stormy';
        } else if (description.includes('rain') || description.includes('drizzle')) {
            weatherThemeClass = 'weather-theme-rainy';
        } else if (description.includes('snow') || description.includes('sleet')) {
            weatherThemeClass = 'weather-theme-snowy';
        } else if (description.includes('fog') || description.includes('mist') || description.includes('haze')) {
            weatherThemeClass = 'weather-theme-foggy';
        } else if (description.includes('cloud') || description.includes('overcast')) {
            weatherThemeClass = 'weather-theme-cloudy';
        } else if (description.includes('clear') || description.includes('sunny') || description.includes('fair')) {
            if (temp > 30) {
                weatherThemeClass = 'weather-theme-hot';
            } else if (temp < 0) {
                weatherThemeClass = 'weather-theme-cold';
            } else {
                weatherThemeClass = 'weather-theme-sunny';
            }
        } else {
            if (temp > 30) {
                weatherThemeClass = 'weather-theme-hot';
            } else if (temp < 0) {
                weatherThemeClass = 'weather-theme-cold';
            } else {
                weatherThemeClass = 'weather-theme-cloudy';
            }
        }
        
        if (weatherThemeClass) {
            document.body.classList.add(weatherThemeClass);
        }
        
        this.currentTheme = weatherThemeClass.replace('weather-theme-', '');
        console.log('Applied themes:', { time: timeThemeClass, weather: weatherThemeClass });
        
    }
    
    getCityLocalHour(timestamp) {
        // 使用天气数据的时间戳，这通常是城市的当地时间
        const cityDate = new Date(timestamp);
        const hour = cityDate.getHours();
        console.log('Timestamp:', timestamp, 'Date:', cityDate, 'Hour:', hour);
        return hour;
    }
    
    isDaytime(currentTime, sunrise, sunset) {
        // 使用日出日落时间判断白天黑夜
        const current = new Date(currentTime);
        const sunriseTime = new Date(sunrise);
        const sunsetTime = new Date(sunset);
        
        console.log('Current:', current, 'Sunrise:', sunriseTime, 'Sunset:', sunsetTime);
        
        return current >= sunriseTime && current < sunsetTime;
    }

    async changeUnit(unit) {
        if (unit === this.currentUnit || !this.currentLocation) return;
        
        this.currentUnit = unit;
        
        document.querySelectorAll('.unit-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`${unit}-btn`).classList.add('active');
        
        await this.loadWeatherForLocation(this.currentLocation);
    }

    getUnitSymbol() {
        switch (this.currentUnit) {
            case 'fahrenheit': return '°F';
            case 'kelvin': return 'K';
            default: return '°C';
        }
    }

    getWindDirection(degrees) {
        const directions = [
            'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
            'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
        ];
        const index = Math.round(degrees / 22.5) % 16;
        return directions[index];
    }

    // 搜索历史管理方法
    addToSearchHistory(cityName, location) {
        const history = this.getSearchHistory();
        
        // 移除已存在的相同城市
        const filteredHistory = history.filter(item => 
            item.name.toLowerCase() !== cityName.toLowerCase()
        );
        
        // 添加新记录到开头
        const newHistory = [{
            name: cityName,
            location: location,
            timestamp: Date.now()
        }, ...filteredHistory];
        
        // 只保留最近5个
        const limitedHistory = newHistory.slice(0, 5);
        
        localStorage.setItem('searchHistory', JSON.stringify(limitedHistory));
        this.updateHistoryDisplay();
    }

    getSearchHistory() {
        try {
            const history = localStorage.getItem('searchHistory');
            return history ? JSON.parse(history) : [];
        } catch (error) {
            console.error('Error reading search history:', error);
            return [];
        }
    }

    updateHistoryDisplay() {
        const history = this.getSearchHistory();
        
        if (history.length === 0) {
            this.elements.historyList.innerHTML = '<div class="history-empty">No recent searches</div>';
            this.elements.searchHistory.style.display = 'none';
            return;
        }
        
        this.elements.historyList.innerHTML = history.map(item => {
            const timeAgo = this.getTimeAgo(item.timestamp);
            return `
                <div class="history-item" data-city="${item.name}">
                    <span class="history-item-name">${item.name}</span>
                    <span class="history-item-time">${timeAgo}</span>
                </div>
            `;
        }).join('');
        
        this.elements.searchHistory.style.display = 'block';
    }

    getTimeAgo(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        return `${days}d ago`;
    }

    clearSearchHistory() {
        localStorage.removeItem('searchHistory');
        this.updateHistoryDisplay();
    }


    showHourlyChart() {
        if (!this.currentWeatherData || !this.currentWeatherData.hourly) return;
        
        document.querySelectorAll('.chart-btn').forEach(btn => btn.classList.remove('active'));
        this.elements.chart24h.classList.add('active');
        
        if (window.chartService) {
            window.chartService.createHourlyTemperatureChart(
                this.currentWeatherData.hourly,
                this.currentTheme
            );
        }
    }

    showDailyChart() {
        if (!this.currentWeatherData || !this.currentWeatherData.daily) return;
        
        document.querySelectorAll('.chart-btn').forEach(btn => btn.classList.remove('active'));
        this.elements.chart7d.classList.add('active');
        
        if (window.chartService) {
            window.chartService.createDailyTemperatureChart(
                this.currentWeatherData.daily,
                this.currentTheme
            );
        }
    }

    downloadChart() {
        if (!window.chartService || !window.chartService.chart) {
            this.showError('No chart available to download');
            return;
        }
        
        const location = this.currentLocation ? 
            `${this.currentLocation.name}_${this.currentLocation.country}` : 
            'weather_chart';
        
        const timestamp = new Date().toISOString().slice(0, 10);
        const filename = `${location}_${timestamp}`;
        
        window.chartService.downloadChart(filename, 'png');
    }

    toggleFavorite() {
        if (!this.currentLocation) {
            this.showError('No location selected');
            return;
        }
        
        try {
            const locationKey = `${this.currentLocation.lat},${this.currentLocation.lon}`;
            const favorites = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
            
            const existingIndex = favorites.findIndex(fav => 
                Math.abs(fav.lat - this.currentLocation.lat) < 0.0001 && 
                Math.abs(fav.lon - this.currentLocation.lon) < 0.0001
            );
            
            if (existingIndex >= 0) {
                // 移除收藏
                favorites.splice(existingIndex, 1);
                localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
                this.showSuccessMessage('Removed from favorites');
                console.log('Removed from favorites:', this.currentLocation.name);
            } else {
                // 添加收藏
                const favorite = {
                    id: Date.now().toString(),
                    name: this.currentLocation.name,
                    country: this.currentLocation.country,
                    lat: this.currentLocation.lat,
                    lon: this.currentLocation.lon,
                    displayName: this.currentLocation.displayName || `${this.currentLocation.name}, ${this.currentLocation.country}`
                };
                favorites.push(favorite);
                localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
                this.showSuccessMessage('Added to favorites');
                console.log('Added to favorites:', favorite);
                
                // 添加收藏后自动打开收藏列表
                setTimeout(() => {
                    this.toggleFavorites();
                }, 500);
            }
            
            this.updateFavoriteButton();
            this.refreshFavoritesList();
            
        } catch (error) {
            console.error('Error toggling favorite:', error);
            this.showError('Failed to update favorites');
        }
    }

    updateFavoriteButton() {
        if (!this.currentLocation) {
            this.elements.favoritesBtn.classList.remove('active');
            this.elements.favoritesBtn.title = 'Add to favorites';
            return;
        }
        
        try {
            const favorites = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
            const isFavorite = favorites.some(fav => 
                fav.lat === this.currentLocation.lat && fav.lon === this.currentLocation.lon
            );
            
            this.elements.favoritesBtn.classList.toggle('active', isFavorite);
            this.elements.favoritesBtn.title = isFavorite ? 'Remove from favorites' : 'Add to favorites';
            
        } catch (error) {
            console.error('Error updating favorite button:', error);
            this.elements.favoritesBtn.classList.remove('active');
        }
    }

    toggleFavorites() {
        this.elements.favoritesSidebar.classList.toggle('open');
        this.elements.favoritesOverlay.classList.toggle('open');
        
        if (this.elements.favoritesSidebar.classList.contains('open')) {
            this.loadFavoritesList();
        }
    }

    closeFavorites() {
        this.elements.favoritesSidebar.classList.remove('open');
        this.elements.favoritesOverlay.classList.remove('open');
    }

    refreshFavoritesList() {
        if (this.elements.favoritesSidebar.classList.contains('open')) {
            this.loadFavoritesList();
        }
    }

    loadFavoritesList() {
        try {
            const favorites = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
            
            // 清理重复项 - 基于经纬度去重
            const uniqueFavorites = [];
            const seenLocations = new Set();
            
            favorites.forEach(favorite => {
                const locationKey = `${favorite.lat.toFixed(4)},${favorite.lon.toFixed(4)}`;
                if (!seenLocations.has(locationKey)) {
                    seenLocations.add(locationKey);
                    uniqueFavorites.push(favorite);
                }
            });
            
            // 如果有重复项被清理，更新localStorage
            if (uniqueFavorites.length !== favorites.length) {
                localStorage.setItem('weatherFavorites', JSON.stringify(uniqueFavorites));
                console.log(`Removed ${favorites.length - uniqueFavorites.length} duplicate favorites`);
            }
            
            this.elements.favoritesList.innerHTML = '';
            
            if (uniqueFavorites.length === 0) {
                this.elements.favoritesList.innerHTML = `
                    <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                        No favorite locations yet
                    </div>
                `;
                return;
            }
            
            uniqueFavorites.forEach(favorite => {
                const favoriteElement = document.createElement('div');
                favoriteElement.className = 'favorite-item';
                
                favoriteElement.innerHTML = `
                    <div class="favorite-info">
                        <div class="favorite-city">${favorite.name}</div>
                        <div class="favorite-country">${favorite.country}</div>
                    </div>
                    <button class="favorite-remove" data-id="${favorite.id}">
                        <svg class="icon" viewBox="0 0 24 24">
                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                        </svg>
                    </button>
                `;
                
                // 点击收藏项切换到该位置
                favoriteElement.addEventListener('click', (e) => {
                    if (!e.target.closest('.favorite-remove')) {
                        this.loadWeatherForLocation({
                            name: favorite.name,
                            country: favorite.country,
                            lat: favorite.lat,
                            lon: favorite.lon,
                            displayName: favorite.displayName
                        });
                        this.closeFavorites();
                    }
                });
                
                // 删除按钮
                const removeBtn = favoriteElement.querySelector('.favorite-remove');
                removeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.removeFavoriteById(favorite.id);
                });
                
                this.elements.favoritesList.appendChild(favoriteElement);
            });
            
        } catch (error) {
            console.error('Error loading favorites list:', error);
            this.elements.favoritesList.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--error-color);">
                    Error loading favorites
                </div>
            `;
        }
    }

    removeFavoriteById(id) {
        try {
            const favorites = JSON.parse(localStorage.getItem('weatherFavorites') || '[]');
            const updatedFavorites = favorites.filter(fav => fav.id !== id);
            localStorage.setItem('weatherFavorites', JSON.stringify(updatedFavorites));
            
            this.loadFavoritesList();
            this.updateFavoriteButton();
            this.showSuccessMessage('Removed from favorites');
            
        } catch (error) {
            console.error('Error removing favorite:', error);
            this.showError('Failed to remove favorite');
        }
    }

    async loadLastLocation() {
        try {
            const lastLocation = window.locationService.loadLocationFromStorage();
            if (lastLocation) {
                await this.loadWeatherForLocation(lastLocation);
                return;
            }
            
            await this.handleLocationClick();
            
        } catch (error) {
            console.error('Failed to load last location:', error);
        }
    }

    setLoading(loading) {
        this.isLoading = loading;
        
        if (loading) {
            this.elements.loadingScreen.style.display = 'flex';
            this.elements.app.style.opacity = '0.5';
            this.elements.app.style.pointerEvents = 'none';
        } else {
            this.elements.loadingScreen.style.display = 'none';
            this.elements.app.style.opacity = '1';
            this.elements.app.style.pointerEvents = 'auto';
        }
    }

    hideLoadingScreen() {
        this.elements.loadingScreen.style.display = 'none';
        this.elements.app.style.opacity = '1';
        this.elements.app.style.pointerEvents = 'auto';
    }

    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorModal.classList.add('open');
    }

    showSuccessMessage(message) {
        // 创建临时成功提示
        const successToast = document.createElement('div');
        successToast.className = 'success-toast';
        successToast.textContent = message;
        successToast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--success-color);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: var(--shadow-lg);
            z-index: 10000;
            font-weight: 500;
            transform: translateX(400px);
            transition: transform 0.3s ease;
        `;
        
        document.body.appendChild(successToast);
        
        // 显示动画
        setTimeout(() => {
            successToast.style.transform = 'translateX(0)';
        }, 100);
        
        // 自动隐藏
        setTimeout(() => {
            successToast.style.transform = 'translateX(400px)';
            setTimeout(() => {
                document.body.removeChild(successToast);
            }, 300);
        }, 2000);
    }

    closeError() {
        this.elements.errorModal.classList.remove('open');
    }

    handleKeyboard(e) {
        if (e.key === 'Escape') {
            this.closeError();
            this.closeFavorites();
        }
        
        if (e.ctrlKey && e.key === 'k') {
            e.preventDefault();
            this.elements.searchInput.focus();
        }
    }

    handleResize() {
        if (window.chartService && window.chartService.chart) {
            window.chartService.chart.resize();
        }
    }

    handleVisibilityChange() {
        if (document.hidden) {
            console.log('Page hidden, pausing updates');
        } else {
            console.log('Page visible, resuming updates');
        }
    }

    getAppState() {
        return {
            currentUnit: this.currentUnit,
            currentLocation: this.currentLocation,
            currentTheme: this.currentTheme,
            isLoading: this.isLoading,
            hasWeatherData: !!this.currentWeatherData
        };
    }

    reset() {
        this.currentLocation = null;
        this.currentWeatherData = null;
        this.currentTheme = 'default';
        
        this.elements.currentLocation.textContent = 'Select Location';
        this.elements.currentTemp.textContent = '--';
        this.elements.currentDescription.textContent = 'Please search for a city to get weather information';
        this.elements.hourlyList.innerHTML = '';
        this.elements.dailyList.innerHTML = '';
        
        document.body.className = '';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.weatherApp = new WeatherApp();
});

window.WeatherApp = WeatherApp;