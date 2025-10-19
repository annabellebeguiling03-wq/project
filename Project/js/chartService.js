class ChartService {
    constructor() {
        this.chart = null;
        this.chartContext = null;
        this.chartType = 'line';
        this.chartData = null;
        this.chartOptions = null;
        
        this.defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            devicePixelRatio: window.devicePixelRatio || 1,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20,
                        font: {
                            size: window.innerWidth < 768 ? 14 : 12,
                            family: "'Inter', sans-serif"
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: true,
                    padding: 12,
                    titleFont: {
                        size: 14,
                        weight: 'bold'
                    },
                    bodyFont: {
                        size: 13
                    }
                }
            },
            scales: {
                x: {
                    display: true,
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        font: {
                            size: 11,
                            family: "'Inter', sans-serif"
                        },
                        color: '#64748b'
                    }
                },
                y: {
                    display: true,
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        font: {
                            size: 11,
                            family: "'Inter', sans-serif"
                        },
                        color: '#64748b'
                    }
                }
            }
        };

        this.colorThemes = {
            primary: {
                primary: '#3b82f6',
                secondary: '#f59e0b',
                tertiary: '#10b981',
                quaternary: '#ef4444'
            },
            night: {
                primary: '#a78bfa',
                secondary: '#fbbf24',
                tertiary: '#34d399',
                quaternary: '#f87171'
            },
            stormy: {
                primary: '#8b5cf6',
                secondary: '#f59e0b',
                tertiary: '#06b6d4',
                quaternary: '#ef4444'
            }
        };
    }

    initChart(canvasId) {
        this.chartContext = document.getElementById(canvasId);
        
        if (!this.chartContext) {
            console.error('Chart canvas element not found:', canvasId);
            return false;
        }

        if (this.chart) {
            this.chart.destroy();
        }

        this.chart = new Chart(this.chartContext, {
            type: this.chartType,
            data: {
                labels: [],
                datasets: []
            },
            options: this.defaultOptions
        });

        return true;
    }

    createHourlyTemperatureChart(hourlyData, theme = 'primary') {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        const colors = this.colorThemes[theme] || this.colorThemes.primary;
        const primaryData = hourlyData.hourly || [];
        const comparisonData = hourlyData.comparison || [];

        const labels = primaryData.map(item => {
            const date = new Date(item.time);
            return date.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        });

        const datasets = [];

        if (primaryData.length > 0) {
            datasets.push({
                label: `${hourlyData.sources[0]} Temperature`,
                data: primaryData.map(item => item.temperature),
                borderColor: colors.primary,
                backgroundColor: colors.primary + '20',
                borderWidth: 3,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: colors.primary,
                pointBorderColor: colors.primary,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointHoverBackgroundColor: colors.primary,
                pointHoverBorderColor: '#ffffff',
                pointHoverBorderWidth: 2
            });
        }

        comparisonData.forEach((compData, index) => {
            const colorKey = Object.keys(colors)[index + 1] || 'secondary';
            const color = colors[colorKey];
            
            datasets.push({
                label: `${compData.source} Temperature`,
                data: compData.data.map(item => item.temperature),
                borderColor: color,
                backgroundColor: color + '20',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: color,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: color,
                pointHoverBorderColor: '#ffffff',
                pointHoverBorderWidth: 2,
                borderDash: [5, 5]
            });
        });

        this.updateChart(labels, datasets, {
            title: '24-Hour Temperature Comparison',
            yAxisLabel: 'Temperature (°C)'
        });
    }

    createDailyTemperatureChart(dailyData, theme = 'primary') {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        const colors = this.colorThemes[theme] || this.colorThemes.primary;
        const primaryData = dailyData.daily || [];
        const comparisonData = dailyData.comparison || [];

        const labels = primaryData.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
            });
        });

        const datasets = [];

        if (primaryData.length > 0) {
            datasets.push({
                label: `${dailyData.sources[0]} High`,
                data: primaryData.map(item => item.tempHigh),
                borderColor: colors.primary,
                backgroundColor: colors.primary + '30',
                borderWidth: 3,
                fill: '+1',
                tension: 0.4,
                pointBackgroundColor: colors.primary,
                pointBorderColor: colors.primary,
                pointRadius: 4,
                pointHoverRadius: 6
            });

            datasets.push({
                label: `${dailyData.sources[0]} Low`,
                data: primaryData.map(item => item.tempLow),
                borderColor: colors.primary,
                backgroundColor: colors.primary + '10',
                borderWidth: 3,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: colors.primary,
                pointBorderColor: colors.primary,
                pointRadius: 4,
                pointHoverRadius: 6
            });
        }

        comparisonData.forEach((compData, index) => {
            const colorKey = Object.keys(colors)[index + 1] || 'secondary';
            const color = colors[colorKey];
            
            datasets.push({
                label: `${compData.source} High`,
                data: compData.data.map(item => item.tempHigh),
                borderColor: color,
                backgroundColor: color + '20',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: color,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderDash: [5, 5]
            });

            datasets.push({
                label: `${compData.source} Low`,
                data: compData.data.map(item => item.tempLow),
                borderColor: color,
                backgroundColor: color + '10',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: color,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderDash: [5, 5]
            });
        });

        this.updateChart(labels, datasets, {
            title: '7-Day Temperature Comparison',
            yAxisLabel: 'Temperature (°C)'
        });
    }

    createHumidityChart(hourlyData, theme = 'primary') {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        const colors = this.colorThemes[theme] || this.colorThemes.primary;
        const primaryData = hourlyData.hourly || [];
        const comparisonData = hourlyData.comparison || [];

        const labels = primaryData.map(item => {
            const date = new Date(item.time);
            return date.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        });

        const datasets = [];

        if (primaryData.length > 0) {
            datasets.push({
                label: `${hourlyData.sources[0]} Humidity`,
                data: primaryData.map(item => item.humidity),
                borderColor: colors.tertiary,
                backgroundColor: colors.tertiary + '30',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: colors.tertiary,
                pointBorderColor: colors.tertiary,
                pointRadius: 4,
                pointHoverRadius: 6
            });
        }

        comparisonData.forEach((compData, index) => {
            const colorKey = Object.keys(colors)[index + 1] || 'secondary';
            const color = colors[colorKey];
            
            datasets.push({
                label: `${compData.source} Humidity`,
                data: compData.data.map(item => item.humidity),
                borderColor: color,
                backgroundColor: color + '20',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: color,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderDash: [5, 5]
            });
        });

        this.updateChart(labels, datasets, {
            title: '24-Hour Humidity Comparison',
            yAxisLabel: 'Humidity (%)',
            yAxisMin: 0,
            yAxisMax: 100
        });
    }

    createWindSpeedChart(hourlyData, theme = 'primary') {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        const colors = this.colorThemes[theme] || this.colorThemes.primary;
        const primaryData = hourlyData.hourly || [];
        const comparisonData = hourlyData.comparison || [];

        const labels = primaryData.map(item => {
            const date = new Date(item.time);
            return date.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        });

        const datasets = [];

        if (primaryData.length > 0) {
            datasets.push({
                label: `${hourlyData.sources[0]} Wind Speed`,
                data: primaryData.map(item => item.windSpeed),
                borderColor: colors.quaternary,
                backgroundColor: colors.quaternary + '30',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: colors.quaternary,
                pointBorderColor: colors.quaternary,
                pointRadius: 4,
                pointHoverRadius: 6
            });
        }

        comparisonData.forEach((compData, index) => {
            const colorKey = Object.keys(colors)[index + 1] || 'secondary';
            const color = colors[colorKey];
            
            datasets.push({
                label: `${compData.source} Wind Speed`,
                data: compData.data.map(item => item.windSpeed),
                borderColor: color,
                backgroundColor: color + '20',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointBackgroundColor: color,
                pointBorderColor: color,
                pointRadius: 3,
                pointHoverRadius: 5,
                borderDash: [5, 5]
            });
        });

        this.updateChart(labels, datasets, {
            title: '24-Hour Wind Speed Comparison',
            yAxisLabel: 'Wind Speed (m/s)'
        });
    }

    updateChart(labels, datasets, options = {}) {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        this.chart.data.labels = labels;
        this.chart.data.datasets = datasets;

        const chartOptions = { ...this.defaultOptions };

        if (options.title) {
            chartOptions.plugins.title = {
                display: true,
                text: options.title,
                font: {
                    size: 16,
                    weight: 'bold',
                    family: "'Inter', sans-serif"
                },
                color: '#1e293b',
                padding: 20
            };
        }

        if (options.yAxisLabel) {
            chartOptions.scales.y.title = {
                display: true,
                text: options.yAxisLabel,
                font: {
                    size: 12,
                    weight: 'bold',
                    family: "'Inter', sans-serif"
                },
                color: '#64748b'
            };
        }

        if (options.yAxisMin !== undefined) {
            chartOptions.scales.y.min = options.yAxisMin;
        }

        if (options.yAxisMax !== undefined) {
            chartOptions.scales.y.max = options.yAxisMax;
        }

        this.chart.options = chartOptions;
        this.chart.update('active');
    }

    changeChartType(type) {
        if (!this.chart || !['line', 'bar', 'radar'].includes(type)) {
            return;
        }

        this.chartType = type;
        this.chart.config.type = type;
        this.chart.update();
    }

    updateTheme(theme) {
        if (!this.chart || !this.colorThemes[theme]) {
            return;
        }

        const colors = this.colorThemes[theme];
        
        this.chart.data.datasets.forEach((dataset, index) => {
            const colorKeys = Object.keys(colors);
            const colorKey = colorKeys[index % colorKeys.length];
            const color = colors[colorKey];
            
            dataset.borderColor = color;
            dataset.backgroundColor = color + '20';
            dataset.pointBackgroundColor = color;
            dataset.pointBorderColor = color;
            dataset.pointHoverBackgroundColor = color;
        });

        this.chart.update();
    }

    exportChart(format = 'png', quality = 1) {
        if (!this.chart) {
            console.error('Chart not initialized');
            return null;
        }

        return this.chart.toBase64Image(format, quality);
    }

    downloadChart(filename = 'weather-chart', format = 'png') {
        if (!this.chart) {
            console.error('Chart not initialized');
            return;
        }

        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = this.exportChart(format);
        link.click();
    }

    resizeChart(width, height) {
        if (!this.chart) {
            return;
        }

        this.chart.resize(width, height);
    }

    toggleDataset(datasetIndex, visible) {
        if (!this.chart || !this.chart.data.datasets[datasetIndex]) {
            return;
        }

        this.chart.data.datasets[datasetIndex].hidden = !visible;
        this.chart.update();
    }

    getChartData() {
        if (!this.chart) {
            return null;
        }

        return {
            labels: this.chart.data.labels,
            datasets: this.chart.data.datasets,
            options: this.chart.options
        };
    }

    destroyChart() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
            this.chartContext = null;
        }
    }

    getChartStats() {
        if (!this.chart) {
            return null;
        }

        const datasets = this.chart.data.datasets;
        const stats = {
            datasetsCount: datasets.length,
            dataPointsCount: datasets.reduce((sum, dataset) => sum + dataset.data.length, 0),
            chartType: this.chart.config.type,
            theme: 'unknown'
        };

        const firstDataset = datasets[0];
        if (firstDataset) {
            const primaryColor = firstDataset.borderColor;
            Object.entries(this.colorThemes).forEach(([themeName, colors]) => {
                if (colors.primary === primaryColor) {
                    stats.theme = themeName;
                }
            });
        }

        return stats;
    }

    addDataPoint(label, values) {
        if (!this.chart) {
            return;
        }

        this.chart.data.labels.push(label);
        
        this.chart.data.datasets.forEach((dataset, index) => {
            if (values[index] !== undefined) {
                dataset.data.push(values[index]);
            }
        });

        this.chart.update('active');
    }

    removeDataPoint(index) {
        if (!this.chart || index < 0 || index >= this.chart.data.labels.length) {
            return;
        }

        this.chart.data.labels.splice(index, 1);
        this.chart.data.datasets.forEach(dataset => {
            dataset.data.splice(index, 1);
        });

        this.chart.update('active');
    }
}

window.chartService = new ChartService();