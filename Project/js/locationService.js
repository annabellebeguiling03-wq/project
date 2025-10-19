class LocationService {
    constructor() {
        this.currentLocation = null;
        this.watchId = null;
        this.searchTimeout = null;
        this.searchResults = [];
        
        this.geoOptions = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000
        };
        
        this.handleGeolocationSuccess = this.handleGeolocationSuccess.bind(this);
        this.handleGeolocationError = this.handleGeolocationError.bind(this);
    }

    async getCurrentPosition() {
        if (!navigator.geolocation) {
            throw new Error('Geolocation is not supported by this browser');
        }

        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        lat: position.coords.latitude,
                        lon: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        timestamp: position.timestamp
                    };
                    resolve(this.currentLocation);
                },
                (error) => {
                    this.handleGeolocationError(error);
                    reject(error);
                },
                this.geoOptions
            );
        });
    }

    startWatchingPosition(callback) {
        if (!navigator.geolocation) {
            throw new Error('Geolocation is not supported by this browser');
        }

        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                this.currentLocation = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: position.timestamp
                };
                if (callback) callback(this.currentLocation);
            },
            this.handleGeolocationError,
            this.geoOptions
        );
    }

    stopWatchingPosition() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    }

    handleGeolocationSuccess(position) {
        this.currentLocation = {
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
        };
    }

    handleGeolocationError(error) {
        let errorMessage = 'Failed to get location information';
        
        switch (error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = 'User denied the request for geolocation';
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = 'Location information is unavailable';
                break;
            case error.TIMEOUT:
                errorMessage = 'The request to get user location timed out';
                break;
            default:
                errorMessage = 'An unknown error occurred while retrieving location';
                break;
        }
        
        console.error('Geolocation error:', errorMessage);
        throw new Error(errorMessage);
    }

    async searchCities(query, onResults) {
        if (!query || query.trim().length < 2) {
            this.searchResults = [];
            if (onResults) onResults([]);
            return;
        }

        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }

        this.searchTimeout = setTimeout(async () => {
            try {
                const results = await window.weatherAPI.searchCities(query);
                this.searchResults = results;
                if (onResults) onResults(results);
            } catch (error) {
                console.error('Failed to search cities:', error);
                this.searchResults = [];
                if (onResults) onResults([]);
            }
        }, 300);
    }

    async reverseGeocode(lat, lon) {
        try {
            const response = await fetch(
                `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${window.weatherAPI.apiKeys.openWeatherMap}`
            );
            
            if (!response.ok) {
                throw new Error(`Reverse geocoding failed: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.length === 0) {
                throw new Error('Unable to find location information');
            }
            
            const location = data[0];
            return {
                name: location.name,
                country: location.country,
                state: location.state,
                lat: location.lat,
                lon: location.lon,
                displayName: `${location.name}${location.state ? ', ' + location.state : ''}, ${location.country}`
            };
            
        } catch (error) {
            console.error('Reverse geocoding failed:', error);
            return {
                name: 'Unknown Location',
                country: '',
                state: '',
                lat: lat,
                lon: lon,
                displayName: `Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`
            };
        }
    }

    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = this.toRadians(lat2 - lat1);
        const dLon = this.toRadians(lon2 - lon1);
        
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
                  Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        
        return Math.round(distance * 100) / 100;
    }

    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }

    isValidCoordinates(lat, lon) {
        return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
    }

    formatCoordinates(lat, lon) {
        const latDir = lat >= 0 ? 'N' : 'S';
        const lonDir = lon >= 0 ? 'E' : 'W';
        
        return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lon).toFixed(4)}°${lonDir}`;
    }

    getTimezoneOffset() {
        return new Date().getTimezoneOffset() / -60;
    }

    formatTimezoneOffset() {
        const offset = this.getTimezoneOffset();
        const sign = offset >= 0 ? '+' : '-';
        const hours = Math.abs(Math.floor(offset));
        const minutes = Math.abs((offset % 1) * 60);
        
        return `UTC${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }

    async checkLocationPermission() {
        if (!navigator.permissions) {
            return 'unknown';
        }

        try {
            const result = await navigator.permissions.query({ name: 'geolocation' });
            return result.state;
        } catch (error) {
            console.error('Failed to check location permission:', error);
            return 'unknown';
        }
    }

    async requestLocationPermission() {
        try {
            const position = await this.getCurrentPosition();
            return true;
        } catch (error) {
            console.error('Failed to request location permission:', error);
            return false;
        }
    }

    getAccuracyDescription(accuracy) {
        if (accuracy < 10) return 'Very accurate';
        if (accuracy < 50) return 'Accurate';
        if (accuracy < 100) return 'Fairly accurate';
        if (accuracy < 500) return 'General';
        return 'Inaccurate';
    }

    saveLocationToStorage(location) {
        try {
            localStorage.setItem('lastLocation', JSON.stringify({
                ...location,
                savedAt: Date.now()
            }));
        } catch (error) {
            console.error('Failed to save location to localStorage:', error);
        }
    }

    loadLocationFromStorage() {
        try {
            const saved = localStorage.getItem('lastLocation');
            if (saved) {
                const location = JSON.parse(saved);
                if (Date.now() - location.savedAt < 3600000) {
                    return location;
                }
            }
        } catch (error) {
            console.error('Failed to load location from localStorage:', error);
        }
        return null;
    }

    clearLocationFromStorage() {
        try {
            localStorage.removeItem('lastLocation');
        } catch (error) {
            console.error('Failed to clear location from localStorage:', error);
        }
    }

    getRecentSearches() {
        try {
            const recent = localStorage.getItem('recentSearches');
            return recent ? JSON.parse(recent) : [];
        } catch (error) {
            console.error('Failed to get recent searches:', error);
            return [];
        }
    }

    addToRecentSearches(location) {
        try {
            let recent = this.getRecentSearches();
            
            recent = recent.filter(item => 
                !(item.lat === location.lat && item.lon === location.lon)
            );
            
            recent.unshift({
                name: location.name,
                country: location.country,
                state: location.state,
                lat: location.lat,
                lon: location.lon,
                displayName: location.displayName,
                searchedAt: Date.now()
            });
            
            recent = recent.slice(0, 10);
            
            localStorage.setItem('recentSearches', JSON.stringify(recent));
        } catch (error) {
            console.error('Failed to add to recent searches:', error);
        }
    }

    clearRecentSearches() {
        try {
            localStorage.removeItem('recentSearches');
        } catch (error) {
            console.error('Failed to clear recent searches:', error);
        }
    }

    getCurrentLocation() {
        return this.currentLocation;
    }

    setCurrentLocation(location) {
        this.currentLocation = location;
    }

    getSearchResults() {
        return this.searchResults;
    }

    clearSearchTimeout() {
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
            this.searchTimeout = null;
        }
    }

    destroy() {
        this.stopWatchingPosition();
        this.clearSearchTimeout();
        this.currentLocation = null;
        this.searchResults = [];
    }
}

window.locationService = new LocationService();