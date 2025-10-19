class WeatherAPI {
    constructor() {
        this.apiKeys = {
            openWeatherMap: 'b5d0b886444099c2449455bde699311a',
            weatherAPI: 'b9daf83921df4f7aa2b102022251910',
            visualCrossing: 'W4Q9M5PENBDFAEDKMV3N86YDH'
        };
        
        this.endpoints = {
            openWeatherMap: {
                current: 'https://api.openweathermap.org/data/2.5/weather',
                forecast: 'https://api.openweathermap.org/data/2.5/forecast',
                daily: 'https://api.openweathermap.org/data/2.5/forecast/daily'
            },
            weatherAPI: {
                current: 'https://api.weatherapi.com/v1/current.json',
                forecast: 'https://api.weatherapi.com/v1/forecast.json'
            },
            visualCrossing: {
                current: 'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline',
                forecast: 'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline',
                daily: 'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline'
            }
        };
        
        this.cache = new Map();
        this.cacheTimeout = 10 * 60 * 1000;
    }

    async getCurrentWeather(lat, lon, unit = 'celsius') {
        const cacheKey = `current_${lat}_${lon}_${unit}`;
        
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return cached.data;
            }
        }

        try {
            const [openWeatherData, weatherAPIData, visualCrossingData] = await Promise.allSettled([
                this.getOpenWeatherMapCurrent(lat, lon, unit),
                this.getWeatherAPICurrent(lat, lon, unit),
                this.getVisualCrossingCurrent(lat, lon, unit)
            ]);

            const results = [];
            if (openWeatherData.status === 'fulfilled') results.push({ source: 'openweathermap', data: openWeatherData.value });
            if (weatherAPIData.status === 'fulfilled') results.push({ source: 'weatherapi', data: weatherAPIData.value });
            if (visualCrossingData.status === 'fulfilled') results.push({ source: 'visualcrossing', data: visualCrossingData.value });

            if (results.length === 0) {
                throw new Error('All weather APIs are unavailable');
            }

            const primaryData = results[0].data;
            const comparisonData = results.slice(1);

            // 合并所有API的数据，优先使用有数据的字段
            const mergedData = { ...primaryData };
            
            // 从其他API补充缺失的数据
            comparisonData.forEach(apiData => {
                if (apiData.data) {
                    // 如果主要数据没有某个字段，使用其他API的数据
                    if (!mergedData.uvIndex && apiData.data.uvIndex) {
                        mergedData.uvIndex = apiData.data.uvIndex;
                    }
                    if (!mergedData.dewPoint && apiData.data.dewPoint) {
                        mergedData.dewPoint = apiData.data.dewPoint;
                    }
                    if (!mergedData.visibility && apiData.data.visibility) {
                        mergedData.visibility = apiData.data.visibility;
                    }
                    if (!mergedData.cloudCover && apiData.data.cloudCover) {
                        mergedData.cloudCover = apiData.data.cloudCover;
                    }
                }
            });

            const normalizedData = {
                ...mergedData,
                comparison: comparisonData,
                sources: results.map(r => r.source),
                timestamp: Date.now()
            };

            this.cache.set(cacheKey, {
                data: normalizedData,
                timestamp: Date.now()
            });

            return normalizedData;

        } catch (error) {
            console.error('Failed to get current weather:', error);
            throw new Error(`Failed to get weather data: ${error.message}`);
        }
    }

    async getHourlyForecast(lat, lon, unit = 'celsius') {
        const cacheKey = `hourly_${lat}_${lon}_${unit}`;
        
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return cached.data;
            }
        }

        try {
            const [openWeatherData, weatherAPIData] = await Promise.allSettled([
                this.getOpenWeatherMapHourly(lat, lon, unit),
                this.getWeatherAPIHourly(lat, lon, unit)
            ]);

            const results = [];
            if (openWeatherData.status === 'fulfilled') results.push({ source: 'openweathermap', data: openWeatherData.value });
            if (weatherAPIData.status === 'fulfilled') results.push({ source: 'weatherapi', data: weatherAPIData.value });

            if (results.length === 0) {
                throw new Error('Unable to get 24-hour forecast data');
            }

            const primaryData = results[0].data;
            const comparisonData = results.slice(1);

            const normalizedData = {
                hourly: primaryData,
                comparison: comparisonData,
                sources: results.map(r => r.source),
                timestamp: Date.now()
            };

            this.cache.set(cacheKey, {
                data: normalizedData,
                timestamp: Date.now()
            });

            return normalizedData;

        } catch (error) {
            console.error('Failed to get 24-hour forecast:', error);
            throw new Error(`Failed to get 24-hour forecast: ${error.message}`);
        }
    }

    async getDailyForecast(lat, lon, unit = 'celsius') {
        const cacheKey = `daily_${lat}_${lon}_${unit}`;
        
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return cached.data;
            }
        }

        try {
            const [openWeatherData, weatherAPIData] = await Promise.allSettled([
                this.getOpenWeatherMapDaily(lat, lon, unit),
                this.getWeatherAPIDaily(lat, lon, unit)
            ]);

            const results = [];
            if (openWeatherData.status === 'fulfilled') results.push({ source: 'openweathermap', data: openWeatherData.value });
            if (weatherAPIData.status === 'fulfilled') results.push({ source: 'weatherapi', data: weatherAPIData.value });

            if (results.length === 0) {
                throw new Error('Unable to get 7-day forecast data');
            }

            const primaryData = results[0].data;
            const comparisonData = results.slice(1);

            const normalizedData = {
                daily: primaryData,
                comparison: comparisonData,
                sources: results.map(r => r.source),
                timestamp: Date.now()
            };

            this.cache.set(cacheKey, {
                data: normalizedData,
                timestamp: Date.now()
            });

            return normalizedData;

        } catch (error) {
            console.error('Failed to get 7-day forecast:', error);
            throw new Error(`Failed to get 7-day forecast: ${error.message}`);
        }
    }

    async searchCities(query) {
        if (!query || query.length < 2) return [];

        try {
            const response = await fetch(
                `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${this.apiKeys.openWeatherMap}`
            );
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const cities = await response.json();
            
            return cities.map(city => ({
                name: city.name,
                country: city.country,
                state: city.state,
                lat: city.lat,
                lon: city.lon,
                displayName: `${city.name}${city.state ? ', ' + city.state : ''}, ${city.country}`
            }));

        } catch (error) {
            console.error('Failed to search cities:', error);
            return [];
        }
    }

    async getOpenWeatherMapCurrent(lat, lon, unit) {
        const unitParam = unit === 'fahrenheit' ? 'imperial' : unit === 'kelvin' ? 'standard' : 'metric';
        const response = await fetch(
            `${this.endpoints.openWeatherMap.current}?lat=${lat}&lon=${lon}&appid=${this.apiKeys.openWeatherMap}&units=${unitParam}&lang=en&exclude=minutely,alerts`
        );
        
        if (!response.ok) {
            throw new Error(`OpenWeatherMap API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeOpenWeatherMapCurrent(data, unit);
    }

    async getOpenWeatherMapHourly(lat, lon, unit) {
        const unitParam = unit === 'fahrenheit' ? 'imperial' : unit === 'kelvin' ? 'standard' : 'metric';
        const response = await fetch(
            `${this.endpoints.openWeatherMap.forecast}?lat=${lat}&lon=${lon}&appid=${this.apiKeys.openWeatherMap}&units=${unitParam}&lang=en`
        );
        
        if (!response.ok) {
            throw new Error(`OpenWeatherMap API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeOpenWeatherMapHourly(data.list.slice(0, 8), unit);
    }

    async getOpenWeatherMapDaily(lat, lon, unit) {
        const unitParam = unit === 'fahrenheit' ? 'imperial' : unit === 'kelvin' ? 'standard' : 'metric';
        const response = await fetch(
            `${this.endpoints.openWeatherMap.forecast}?lat=${lat}&lon=${lon}&appid=${this.apiKeys.openWeatherMap}&units=${unitParam}&lang=en&cnt=40`
        );
        
        if (!response.ok) {
            throw new Error(`OpenWeatherMap API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeOpenWeatherMapDaily(data.list, unit);
    }

    async getWeatherAPICurrent(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.weatherAPI.current}?key=${this.apiKeys.weatherAPI}&q=${lat},${lon}&lang=en`
        );
        
        if (!response.ok) {
            throw new Error(`WeatherAPI error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeWeatherAPICurrent(data, unit);
    }

    async getWeatherAPIHourly(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.weatherAPI.forecast}?key=${this.apiKeys.weatherAPI}&q=${lat},${lon}&days=2&lang=en`
        );
        
        if (!response.ok) {
            throw new Error(`WeatherAPI error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeWeatherAPIHourly(data.forecast.forecastday[0].hour.slice(0, 24), unit);
    }

    async getWeatherAPIDaily(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.weatherAPI.forecast}?key=${this.apiKeys.weatherAPI}&q=${lat},${lon}&days=7&lang=en`
        );
        
        if (!response.ok) {
            throw new Error(`WeatherAPI error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeWeatherAPIDaily(data.forecast.forecastday, unit);
    }

    async getVisualCrossingCurrent(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.visualCrossing.current}/${lat},${lon}/today?unitGroup=${unit === 'fahrenheit' ? 'us' : 'metric'}&key=${this.apiKeys.visualCrossing}&contentType=json`
        );
        
        if (!response.ok) {
            throw new Error(`Visual Crossing API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeVisualCrossingCurrent(data.currentConditions, unit);
    }

    async getVisualCrossingHourly(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.visualCrossing.forecast}/${lat},${lon}/today?unitGroup=${unit === 'fahrenheit' ? 'us' : 'metric'}&key=${this.apiKeys.visualCrossing}&contentType=json&include=hours`
        );
        
        if (!response.ok) {
            throw new Error(`Visual Crossing API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeVisualCrossingHourly(data.days[0].hours, unit);
    }

    async getWeatherbitHourly(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.weatherbit.forecast}?lat=${lat}&lon=${lon}&key=${this.apiKeys.weatherbit}&lang=en&hours=24&units=${unit === 'fahrenheit' ? 'I' : unit === 'kelvin' ? 'S' : 'M'}`
        );
        
        if (!response.ok) {
            throw new Error(`Weatherbit API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeWeatherbitHourly(data.data, unit);
    }

    async getWeatherbitDaily(lat, lon, unit) {
        const response = await fetch(
            `${this.endpoints.weatherbit.daily}?lat=${lat}&lon=${lon}&key=${this.apiKeys.weatherbit}&lang=en&days=7&units=${unit === 'fahrenheit' ? 'I' : unit === 'kelvin' ? 'S' : 'M'}`
        );
        
        if (!response.ok) {
            throw new Error(`Weatherbit API error: ${response.status}`);
        }
        
        const data = await response.json();
        return this.normalizeWeatherbitDaily(data.data, unit);
    }

    normalizeOpenWeatherMapCurrent(data, unit) {
        return {
            temperature: Math.round(data.main.temp),
            feelsLike: Math.round(data.main.feels_like),
            humidity: data.main.humidity,
            pressure: data.main.pressure,
            windSpeed: data.wind.speed,
            windDirection: data.wind.deg,
            description: data.weather[0].description,
            icon: data.weather[0].icon,
            visibility: data.visibility / 1000,
            uvIndex: data.uvi || null,
            cloudiness: data.clouds.all,
            cloudCover: data.clouds.all,
            dewPoint: data.main.dew_point ? Math.round(data.main.dew_point) : null,
            location: {
                name: data.name,
                country: data.sys.country,
                lat: data.coord.lat,
                lon: data.coord.lon
            },
            timestamp: data.dt * 1000,
            sunrise: data.sys.sunrise * 1000,
            sunset: data.sys.sunset * 1000
        };
    }

    normalizeOpenWeatherMapHourly(data, unit) {
        return data.map(item => ({
            time: item.dt * 1000,
            temperature: Math.round(item.main.temp),
            feelsLike: Math.round(item.main.feels_like),
            humidity: item.main.humidity,
            pressure: item.main.pressure,
            windSpeed: item.wind.speed,
            description: item.weather[0].description,
            icon: item.weather[0].icon,
            precipitation: item.rain?.['3h'] || item.snow?.['3h'] || 0,
            cloudiness: item.clouds.all
        }));
    }

    normalizeOpenWeatherMapDaily(data, unit) {
        const dailyData = {};
        
        data.forEach(item => {
            const date = new Date(item.dt * 1000).toDateString();
            
            if (!dailyData[date]) {
                dailyData[date] = {
                    date: item.dt * 1000,
                    temps: [],
                    descriptions: [],
                    icons: [],
                    humidity: [],
                    windSpeed: [],
                    precipitation: 0
                };
            }
            
            dailyData[date].temps.push(item.main.temp);
            dailyData[date].descriptions.push(item.weather[0].description);
            dailyData[date].icons.push(item.weather[0].icon);
            dailyData[date].humidity.push(item.main.humidity);
            dailyData[date].windSpeed.push(item.wind.speed);
            dailyData[date].precipitation += item.rain?.['3h'] || item.snow?.['3h'] || 0;
        });
        
        return Object.values(dailyData).map(day => ({
            date: day.date,
            tempHigh: Math.round(Math.max(...day.temps)),
            tempLow: Math.round(Math.min(...day.temps)),
            description: day.descriptions[Math.floor(day.descriptions.length / 2)],
            icon: day.icons[Math.floor(day.icons.length / 2)],
            humidity: Math.round(day.humidity.reduce((a, b) => a + b, 0) / day.humidity.length),
            windSpeed: Math.round(day.windSpeed.reduce((a, b) => a + b, 0) / day.windSpeed.length),
            precipitation: Math.round(day.precipitation * 10) / 10
        })).slice(0, 7);
    }

    normalizeWeatherAPICurrent(data, unit) {
        const temp = unit === 'fahrenheit' ? data.current.temp_f : unit === 'kelvin' ? data.current.temp_c + 273.15 : data.current.temp_c;
        const feelsLike = unit === 'fahrenheit' ? data.current.feelslike_f : unit === 'kelvin' ? data.current.feelslike_c + 273.15 : data.current.feelslike_c;
        
        return {
            temperature: Math.round(temp),
            feelsLike: Math.round(feelsLike),
            humidity: data.current.humidity,
            pressure: data.current.pressure_mb,
            windSpeed: data.current.wind_kph / 3.6,
            windDirection: data.current.wind_degree,
            description: data.current.condition.text,
            icon: this.convertWeatherAPIIcon(data.current.condition.icon),
            visibility: data.current.vis_km,
            uvIndex: data.current.uv || null,
            cloudiness: data.current.cloud,
            cloudCover: data.current.cloud,
            dewPoint: data.current.dewpoint_c ? Math.round(unit === 'fahrenheit' ? data.current.dewpoint_f : data.current.dewpoint_c) : null,
            location: {
                name: data.location.name,
                country: data.location.country,
                lat: data.location.lat,
                lon: data.location.lon
            },
            timestamp: data.current.last_updated_epoch * 1000,
            sunrise: new Date(data.forecast.forecastday[0].astro.sunrise).getTime(),
            sunset: new Date(data.forecast.forecastday[0].I.sunset).getTime()
        };
    }

    normalizeWeatherAPIHourly(data, unit) {
        return data.map(item => {
            const temp = unit === 'fahrenheit' ? item.temp_f : unit === 'kelvin' ? item.temp_c + 273.15 : item.temp_c;
            const feelsLike = unit === 'fahrenheit' ? item.feelslike_f : unit === 'kelvin' ? item.feelslike_c + 273.15 : item.feelslike_c;
            
            return {
                time: item.time_epoch * 1000,
                temperature: Math.round(temp),
                feelsLike: Math.round(feelsLike),
                humidity: item.humidity,
                pressure: item.pressure_mb,
                windSpeed: item.wind_kph / 3.6,
                description: item.condition.text,
                icon: this.convertWeatherAPIIcon(item.condition.icon),
                precipitation: item.precip_mm,
                cloudiness: item.cloud
            };
        });
    }

    normalizeWeatherAPIDaily(data, unit) {
        return data.map(day => {
            const tempHigh = unit === 'fahrenheit' ? day.day.maxtemp_f : unit === 'kelvin' ? day.day.maxtemp_c + 273.15 : day.day.maxtemp_c;
            const tempLow = unit === 'fahrenheit' ? day.day.mintemp_f : unit === 'kelvin' ? day.day.mintemp_c + 273.15 : day.day.mintemp_c;
            
            return {
                date: day.date_epoch * 1000,
                tempHigh: Math.round(tempHigh),
                tempLow: Math.round(tempLow),
                description: day.day.condition.text,
                icon: this.convertWeatherAPIIcon(day.day.condition.icon),
                humidity: day.day.avghumidity,
                windSpeed: day.day.maxwind_kph / 3.6,
                precipitation: day.day.totalprecip_mm
            };
        });
    }

    normalizeWeatherbitCurrent(data, unit) {
        const temp = unit === 'fahrenheit' ? data.temp : unit === 'kelvin' ? data.temp + 273.15 : data.temp;
        const feelsLike = unit === 'fahrenheit' ? data.app_temp : unit === 'kelvin' ? data.app_temp + 273.15 : data.app_temp;
        
        return {
            temperature: Math.round(temp),
            feelsLike: Math.round(feelsLike),
            humidity: data.rh,
            pressure: data.pres,
            windSpeed: data.wind_spd,
            windDirection: data.wind_dir,
            description: data.weather.description,
            icon: this.convertWeatherbitIcon(data.weather.icon),
            visibility: data.vis,
            uvIndex: data.uv,
            cloudiness: data.clouds,
            location: {
                name: data.city_name,
                country: data.country_code,
                lat: data.lat,
                lon: data.lon
            },
            timestamp: Date.now(),
            sunrise: new Date(data.sunrise).getTime(),
            sunset: new Date(data.sunset).getTime()
        };
    }

    normalizeWeatherbitHourly(data, unit) {
        return data.map(item => {
            const temp = unit === 'fahrenheit' ? item.temp : unit === 'kelvin' ? item.temp + 273.15 : item.temp;
            const feelsLike = unit === 'fahrenheit' ? item.app_temp : unit === 'kelvin' ? item.app_temp + 273.15 : item.app_temp;
            
            return {
                time: new Date(item.timestamp_local).getTime(),
                temperature: Math.round(temp),
                feelsLike: Math.round(feelsLike),
                humidity: item.rh,
                pressure: item.pres,
                windSpeed: item.wind_spd,
                description: item.weather.description,
                icon: this.convertWeatherbitIcon(item.weather.icon),
                precipitation: item.precip,
                cloudiness: item.clouds
            };
        });
    }

    normalizeWeatherbitDaily(data, unit) {
        return data.map(day => {
            const tempHigh = unit === 'fahrenheit' ? day.max_temp : unit === 'kelvin' ? day.max_temp + 273.15 : day.max_temp;
            const tempLow = unit === 'fahrenheit' ? day.min_temp : unit === 'kelvin' ? day.min_temp + 273.15 : day.min_temp;
            
            return {
                date: new Date(day.datetime).getTime(),
                tempHigh: Math.round(tempHigh),
                tempLow: Math.round(tempLow),
                description: day.weather.description,
                icon: this.convertWeatherbitIcon(day.weather.icon),
                humidity: day.rh,
                windSpeed: day.wind_spd,
                precipitation: day.precip
            };
        });
    }

    convertWeatherAPIIcon(icon) {
        const iconMap = {
            '113': '01d',
            '116': '02d',
            '119': '03d',
            '122': '04d',
            '143': '50d',
            '176': '10d',
            '179': '13d',
            '182': '13d',
            '185': '09d',
            '200': '11d',
            '227': '13d',
            '230': '13d',
            '248': '50d',
            '260': '50d',
            '263': '09d',
            '266': '10d',
            '281': '09d',
            '284': '09d',
            '293': '09d',
            '296': '10d',
            '299': '10d',
            '302': '10d',
            '305': '10d',
            '308': '10d',
            '311': '09d',
            '314': '09d',
            '317': '09d',
            '320': '09d',
            '323': '13d',
            '326': '13d',
            '329': '13d',
            '332': '13d',
            '335': '13d',
            '338': '13d',
            '350': '09d',
            '353': '10d',
            '356': '10d',
            '359': '10d',
            '362': '13d',
            '365': '13d',
            '368': '13d',
            '371': '13d',
            '374': '13d',
            '377': '13d',
            '386': '11d',
            '389': '11d',
            '392': '11d',
            '395': '13d'
        };
        
        return iconMap[icon] || '01d';
    }

    convertWeatherbitIcon(icon) {
        const iconMap = {
            'c01d': '01d', 'c01n': '01n',
            'c02d': '02d', 'c02n': '02n',
            'c03d': '03d', 'c03n': '03n',
            'c04d': '04d', 'c04n': '04n',
            'a01d': '50d', 'a01n': '50n',
            'a02d': '50d', 'a02n': '50n',
            'a03d': '50d', 'a03n': '50n',
            'a04d': '50d', 'a04n': '50n',
            'a05d': '50d', 'a05n': '50n',
            'a06d': '50d', 'a06n': '50n',
            'd01d': '09d', 'd01n': '09n',
            'd02d': '09d', 'd02n': '09n',
            'd03d': '09d', 'd03n': '09n',
            'r01d': '10d', 'r01n': '10n',
            'r02d': '10d', 'r02n': '10n',
            'r03d': '10d', 'r03n': '10n',
            'r04d': '10d', 'r04n': '10n',
            'r05d': '10d', 'r05n': '10n',
            'r06d': '10d', 'r06n': '10n',
            's01d': '13d', 's01n': '13n',
            's02d': '13d', 's02n': '13n',
            's03d': '13d', 's03n': '13n',
            's04d': '13d', 's04n': '13n',
            's05d': '13d', 's05n': '13n',
            's06d': '13d', 's06n': '13n',
            't01d': '11d', 't01n': '11n',
            't02d': '11d', 't02n': '11n',
            't03d': '11d', 't03n': '11n',
            't04d': '11d', 't04n': '11n',
            't05d': '11d', 't05n': '11n'
        };
        
        return iconMap[icon] || '01d';
    }

    clearCache() {
        this.cache.clear();
    }

    normalizeVisualCrossingCurrent(data, unit) {
        const temp = unit === 'fahrenheit' ? data.temp : unit === 'kelvin' ? data.temp + 273.15 : data.temp;
        const feelsLike = unit === 'fahrenheit' ? data.feelslike : unit === 'kelvin' ? data.feelslike + 273.15 : data.feelslike;
        
        return {
            temperature: Math.round(temp),
            feelsLike: Math.round(feelsLike),
            humidity: data.humidity,
            pressure: data.pressure,
            windSpeed: data.windspeed,
            windDirection: data.winddir,
            description: data.conditions,
            icon: this.convertVisualCrossingIcon(data.icon),
            visibility: data.visibility,
            uvIndex: data.uvindex || null,
            cloudiness: data.cloudcover,
            cloudCover: data.cloudcover,
            dewPoint: data.dew ? Math.round(unit === 'fahrenheit' ? data.dew : data.dew) : null,
            timestamp: data.datetime
        };
    }

    normalizeVisualCrossingHourly(data, unit) {
        return data.map(hour => {
            const temp = unit === 'fahrenheit' ? hour.temp : unit === 'kelvin' ? hour.temp + 273.15 : hour.temp;
            const feelsLike = unit === 'fahrenheit' ? hour.feelslike : unit === 'kelvin' ? hour.feelslike + 273.15 : hour.feelslike;
            
            return {
                time: hour.datetime,
                temperature: Math.round(temp),
                feelsLike: Math.round(feelsLike),
                humidity: hour.humidity,
                pressure: hour.pressure,
                windSpeed: hour.windspeed,
                windDirection: hour.winddir,
                description: hour.conditions,
                icon: this.convertVisualCrossingIcon(hour.icon),
                visibility: hour.visibility,
                uvIndex: hour.uvindex,
                cloudiness: hour.cloudcover
            };
        });
    }

    convertVisualCrossingIcon(icon) {
        const iconMap = {
            'clear-day': 'sun',
            'clear-night': 'moon',
            'rain': 'cloud-rain',
            'snow': 'snowflake',
            'sleet': 'cloud-snow',
            'wind': 'wind',
            'fog': 'smog',
            'cloudy': 'cloud',
            'partly-cloudy-day': 'cloud-sun',
            'partly-cloudy-night': 'cloud-moon'
        };
        return iconMap[icon] || 'sun';
    }

    getCacheStats() {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys())
        };
    }
}

window.weatherAPI = new WeatherAPI();