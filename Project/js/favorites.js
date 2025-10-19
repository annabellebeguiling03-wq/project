class FavoritesService {
    constructor() {
        this.favorites = [];
        this.storageKey = 'weatherFavorites';
        this.maxFavorites = 20;
        
        this.loadFavorites();
    }

    addFavorite(location) {
        if (!location || !location.lat || !location.lon) {
            console.error('Invalid location information');
            return false;
        }

        if (this.isFavorite(location.lat, location.lon)) {
            console.warn('Location already exists in favorites');
            return false;
        }

        if (this.favorites.length >= this.maxFavorites) {
            this.favorites.shift();
        }

        const favorite = {
            id: this.generateId(),
            name: location.name || 'Unknown Location',
            country: location.country || '',
            state: location.state || '',
            lat: location.lat,
            lon: location.lon,
            displayName: location.displayName || `${location.name || 'Unknown Location'}, ${location.country || ''}`,
            addedAt: Date.now(),
            weatherData: null
        };

        this.favorites.push(favorite);
        this.saveFavorites();
        
        console.log('Location added to favorites:', favorite.displayName);
        return true;
    }

    removeFavorite(lat, lon) {
        const index = this.favorites.findIndex(fav => 
            Math.abs(fav.lat - lat) < 0.0001 && Math.abs(fav.lon - lon) < 0.0001
        );

        if (index === -1) {
            console.warn('Location not found in favorites');
            return false;
        }

        const removed = this.favorites.splice(index, 1)[0];
        this.saveFavorites();
        
        console.log('Location removed from favorites:', removed.displayName);
        return true;
    }

    removeFavoriteById(id) {
        const index = this.favorites.findIndex(fav => fav.id === id);
        
        if (index === -1) {
            console.warn('Favorite ID not found');
            return false;
        }

        const removed = this.favorites.splice(index, 1)[0];
        this.saveFavorites();
        
        console.log('Location removed from favorites:', removed.displayName);
        return true;
    }

    isFavorite(lat, lon) {
        return this.favorites.some(fav => 
            Math.abs(fav.lat - lat) < 0.0001 && Math.abs(fav.lon - lon) < 0.0001
        );
    }

    getFavorites() {
        return [...this.favorites];
    }

    getFavoritesCount() {
        return this.favorites.length;
    }

    clearFavorites() {
        this.favorites = [];
        this.saveFavorites();
        console.log('All favorites cleared');
    }

    updateFavoriteWeather(lat, lon, weatherData) {
        const favorite = this.favorites.find(fav => 
            Math.abs(fav.lat - lat) < 0.0001 && Math.abs(fav.lon - lon) < 0.0001
        );

        if (favorite) {
            favorite.weatherData = {
                ...weatherData,
                updatedAt: Date.now()
            };
            this.saveFavorites();
        }
    }

    getFavoriteWeather(lat, lon) {
        const favorite = this.favorites.find(fav => 
            Math.abs(fav.lat - lat) < 0.0001 && Math.abs(fav.lon - lon) < 0.0001
        );

        return favorite ? favorite.weatherData : null;
    }

    searchFavorites(query) {
        if (!query || query.trim().length === 0) {
            return this.getFavorites();
        }

        const lowerQuery = query.toLowerCase();
        return this.favorites.filter(fav => 
            fav.name.toLowerCase().includes(lowerQuery) ||
            fav.country.toLowerCase().includes(lowerQuery) ||
            fav.displayName.toLowerCase().includes(lowerQuery)
        );
    }

    filterByCountry(country) {
        if (!country) return this.getFavorites();
        
        return this.favorites.filter(fav => 
            fav.country.toLowerCase() === country.toLowerCase()
        );
    }

    getStats() {
        const countries = {};
        let totalWeatherUpdates = 0;
        let recentAdditions = 0;
        const now = Date.now();
        const weekAgo = now - (7 * 24 * 60 * 60 * 1000);

        this.favorites.forEach(fav => {
            if (fav.country) {
                countries[fav.country] = (countries[fav.country] || 0) + 1;
            }

            if (fav.weatherData && fav.weatherData.updatedAt) {
                totalWeatherUpdates++;
            }

            if (fav.addedAt > weekAgo) {
                recentAdditions++;
            }
        });

        return {
            total: this.favorites.length,
            countries: Object.keys(countries).length,
            countryBreakdown: countries,
            withWeatherData: totalWeatherUpdates,
            recentAdditions: recentAdditions,
            oldestFavorite: this.favorites.length > 0 ? 
                Math.min(...this.favorites.map(fav => fav.addedAt)) : null,
            newestFavorite: this.favorites.length > 0 ? 
                Math.max(...this.favorites.map(fav => fav.addedAt)) : null
        };
    }

    exportFavorites() {
        return JSON.stringify({
            favorites: this.favorites,
            exportedAt: Date.now(),
            version: '1.0'
        }, null, 2);
    }

    importFavorites(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (!data.favorites || !Array.isArray(data.favorites)) {
                throw new Error('Invalid favorites data format');
            }

            const validFavorites = data.favorites.filter(fav => 
                fav && typeof fav.lat === 'number' && typeof fav.lon === 'number' &&
                fav.lat >= -90 && fav.lat <= 90 && fav.lon >= -180 && fav.lon <= 180
            );

            if (validFavorites.length === 0) {
                throw new Error('No valid favorites data');
            }

            const existingCoords = new Set(
                this.favorites.map(fav => `${fav.lat},${fav.lon}`)
            );

            const newFavorites = validFavorites.filter(fav => 
                !existingCoords.has(`${fav.lat},${fav.lon}`)
            );

            newFavorites.forEach(fav => {
                fav.id = this.generateId();
                fav.addedAt = fav.addedAt || Date.now();
                this.favorites.push(fav);
            });

            if (this.favorites.length > this.maxFavorites) {
                this.favorites = this.favorites
                    .sort((a, b) => b.addedAt - a.addedAt)
                    .slice(0, this.maxFavorites);
            }

            this.saveFavorites();
            console.log(`Successfully imported ${newFavorites.length} favorites`);
            return true;

        } catch (error) {
            console.error('Failed to import favorites:', error);
            return false;
        }
    }

    generateId() {
        return 'fav_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    loadFavorites() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                const data = JSON.parse(stored);
                this.favorites = Array.isArray(data) ? data : [];
                
                this.favorites = this.favorites.filter(fav => 
                    fav && typeof fav.lat === 'number' && typeof fav.lon === 'number' &&
                    fav.lat >= -90 && fav.lat <= 90 && fav.lon >= -180 && fav.lon <= 180
                );

                this.favorites.forEach(fav => {
                    if (!fav.id) {
                        fav.id = this.generateId();
                    }
                    if (!fav.addedAt) {
                        fav.addedAt = Date.now();
                    }
                });

                console.log(`Loaded ${this.favorites.length} favorites`);
            }
        } catch (error) {
            console.error('Failed to load favorites:', error);
            this.favorites = [];
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.favorites));
        } catch (error) {
            console.error('Failed to save favorites:', error);
        }
    }

    cleanExpiredWeatherData(maxAge = 24 * 60 * 60 * 1000) {
        const now = Date.now();
        let cleaned = 0;

        this.favorites.forEach(fav => {
            if (fav.weatherData && fav.weatherData.updatedAt) {
                if (now - fav.weatherData.updatedAt > maxAge) {
                    fav.weatherData = null;
                    cleaned++;
                }
            }
        });

        if (cleaned > 0) {
            this.saveFavorites();
            console.log(`Cleaned ${cleaned} expired weather data entries`);
        }
    }

    getPopularFavorites(limit = 5) {
        return this.favorites
            .sort((a, b) => b.addedAt - a.addedAt)
            .slice(0, limit);
    }

    getFavoritesWithWeather() {
        return this.favorites.filter(fav => fav.weatherData);
    }

    async batchUpdateWeather(updateFunction) {
        const favoritesWithWeather = this.getFavoritesWithWeather();
        let updated = 0;

        for (const favorite of favoritesWithWeather) {
            try {
                const weatherData = await updateFunction(favorite.lat, favorite.lon);
                if (weatherData) {
                    this.updateFavoriteWeather(favorite.lat, favorite.lon, weatherData);
                    updated++;
                }
            } catch (error) {
                console.error(`Failed to update weather data for ${favorite.displayName}:`, error);
            }
        }

        console.log(`Batch updated weather data for ${updated} favorites`);
    }
}

window.favoritesService = new FavoritesService();