import React, { useState, useEffect } from 'react';
import { Cloud, CloudRain, Wind, Droplets, Eye, AlertTriangle, MapPin, RefreshCw, CloudLightning, CloudSnow, Sun, CloudDrizzle, Plus, X, TrendingUp, Navigation, History, Home } from 'lucide-react';

const StormAlertApp = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [locations, setLocations] = useState(() => {
    const saved = localStorage.getItem('weatherLocations');
    return saved ? JSON.parse(saved) : [{ id: 1, name: 'London', data: null, alerts: [] }];
  });
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [historicalData, setHistoricalData] = useState(null);
  const [mode, setMode] = useState('live');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [nextRefresh, setNextRefresh] = useState(300);

  const demoData = {
    'London': { name: 'London', sys: { country: 'GB' }, coord: { lat: 51.5074, lon: -0.1278 }, main: { temp: 8, feels_like: 5, humidity: 72, pressure: 1013 }, wind: { speed: 4.5, deg: 230 }, weather: [{ main: 'Clouds', description: 'partly cloudy' }], visibility: 10000 },
    'Sydney': { name: 'Sydney', sys: { country: 'AU' }, coord: { lat: -33.8688, lon: 151.2093 }, main: { temp: 28, feels_like: 30, humidity: 88, pressure: 1008 }, wind: { speed: 18.5, deg: 90 }, weather: [{ main: 'Rain', description: 'heavy rain' }], visibility: 6000 },
    'New York': { name: 'New York', sys: { country: 'US' }, coord: { lat: 40.7128, lon: -74.0060 }, main: { temp: -2, feels_like: -8, humidity: 65, pressure: 1020 }, wind: { speed: 6.2, deg: 315 }, weather: [{ main: 'Snow', description: 'light snow' }], visibility: 8000 },
    'Miami': { name: 'Miami', sys: { country: 'US' }, coord: { lat: 25.7617, lon: -80.1918 }, main: { temp: 32, feels_like: 38, humidity: 75, pressure: 1010 }, wind: { speed: 22.4, deg: 120 }, weather: [{ main: 'Thunderstorm', description: 'thunderstorm' }], visibility: 5000 },
    'Tokyo': { name: 'Tokyo', sys: { country: 'JP' }, coord: { lat: 35.6762, lon: 139.6503 }, main: { temp: 15, feels_like: 14, humidity: 58, pressure: 1015 }, wind: { speed: 3.1, deg: 180 }, weather: [{ main: 'Clear', description: 'clear sky' }], visibility: 10000 }
  };

  const fetchWeatherLive = async (city) => {
    try {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) throw new Error('City not found');
      
      const { latitude, longitude, name, country } = geoData.results[0];
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure&hourly=weather_code,wind_speed_10m&timezone=auto&forecast_days=1`);
      const weather = await weatherRes.json();
      
      return {
        name,
        sys: { country },
        coord: { lat: latitude, lon: longitude },
        main: {
          temp: weather.current.temperature_2m,
          feels_like: weather.current.apparent_temperature,
          humidity: weather.current.relative_humidity_2m,
          pressure: weather.current.surface_pressure
        },
        wind: {
          speed: weather.current.wind_speed_10m / 3.6,
          deg: weather.current.wind_direction_10m
        },
        weather: [{
          main: getWeatherCondition(weather.current.weather_code),
          description: getWeatherDescription(weather.current.weather_code)
        }],
        visibility: 10000,
        hourly: weather.hourly
      };
    } catch (err) {
      throw err;
    }
  };

  const fetchHistoricalData = async (location) => {
    if (mode === 'demo') {
      const mockHistory = Array.from({ length: 30 }, (_, i) => ({
        date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        temp: Math.round(location.data.main.temp + (Math.random() - 0.5) * 10),
        tempMax: Math.round(location.data.main.temp + Math.random() * 5),
        tempMin: Math.round(location.data.main.temp - Math.random() * 5)
      }));
      setHistoricalData(mockHistory);
      return;
    }

    try {
      const endDate = new Date();
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 30);
      
      const res = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?latitude=${location.data.coord.lat}&longitude=${location.data.coord.lon}&start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean&timezone=auto`
      );
      const data = await res.json();
      
      const history = data.daily.time.map((date, i) => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        temp: Math.round(data.daily.temperature_2m_mean[i]),
        tempMax: Math.round(data.daily.temperature_2m_max[i]),
        tempMin: Math.round(data.daily.temperature_2m_min[i])
      }));
      
      setHistoricalData(history);
    } catch (err) {
      console.error('Historical data fetch failed:', err);
      setHistoricalData(null);
    }
  };

  const fetchWeatherForLocation = async (locationName) => {
    if (mode === 'live') {
      try {
        return await fetchWeatherLive(locationName);
      } catch (err) {
        const cityKey = Object.keys(demoData).find(k => k.toLowerCase() === locationName.toLowerCase());
        return cityKey ? demoData[cityKey] : demoData['London'];
      }
    } else {
      const cityKey = Object.keys(demoData).find(k => k.toLowerCase() === locationName.toLowerCase());
      return cityKey ? demoData[cityKey] : demoData['London'];
    }
  };

  const refreshAllLocations = async () => {
    setLoading(true);
    const updated = await Promise.all(
      locations.map(async (loc) => {
        const data = await fetchWeatherForLocation(loc.name);
        return { ...loc, data, alerts: generateAlerts(data) };
      })
    );
    setLocations(updated);
    localStorage.setItem('weatherLocations', JSON.stringify(updated));
    setLastUpdated(new Date());
    setNextRefresh(300);
    setLoading(false);
  };

  const addLocation = async () => {
    if (!inputValue.trim()) return;
    setLoading(true);
    setError(null);
    
    try {
      const data = await fetchWeatherForLocation(inputValue);
      const newLocation = {
        id: Date.now(),
        name: data.name,
        data,
        alerts: generateAlerts(data)
      };
      
      const updated = [...locations, newLocation];
      setLocations(updated);
      localStorage.setItem('weatherLocations', JSON.stringify(updated));
      setInputValue('');
    } catch (err) {
      setError(`Could not add "${inputValue}". Try another city.`);
    }
    setLoading(false);
  };

  const removeLocation = (id) => {
    const updated = locations.filter(loc => loc.id !== id);
    setLocations(updated);
    localStorage.setItem('weatherLocations', JSON.stringify(updated));
  };

  const getWeatherCondition = (code) => {
    if (code === 0) return 'Clear';
    if (code <= 3) return 'Clouds';
    if (code <= 49) return 'Fog';
    if (code <= 69) return 'Rain';
    if (code <= 79) return 'Snow';
    if (code <= 84) return 'Drizzle';
    if (code <= 86) return 'Rain';
    if (code >= 95) return 'Thunderstorm';
    return 'Clouds';
  };

  const getWeatherDescription = (code) => {
    const descriptions = {
      0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast',
      45: 'foggy', 51: 'light drizzle', 53: 'moderate drizzle', 55: 'dense drizzle',
      61: 'slight rain', 63: 'moderate rain', 65: 'heavy rain',
      71: 'slight snow', 73: 'moderate snow', 75: 'heavy snow',
      80: 'rain showers', 81: 'moderate rain showers', 82: 'violent rain showers',
      95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'heavy thunderstorm'
    };
    return descriptions[code] || 'unknown';
  };

  const generateAlerts = (current) => {
    const alerts = [];
    if (current.wind.speed > 15) {
      alerts.push({ severity: 'warning', title: 'High Wind Warning', description: `Wind speeds of ${Math.round(current.wind.speed)} m/s detected.`, icon: Wind });
    }
    if (current.main.temp < 0) {
      alerts.push({ severity: 'advisory', title: 'Freezing Temperature', description: `${Math.round(current.main.temp)}°C. Watch for ice.`, icon: CloudSnow });
    }
    if (current.weather[0].main === 'Thunderstorm') {
      alerts.push({ severity: 'severe', title: 'Thunderstorm Alert', description: 'Seek shelter immediately.', icon: CloudLightning });
    }
    if (current.main.humidity > 85 && current.weather[0].main === 'Rain') {
      alerts.push({ severity: 'warning', title: 'Flood Warning', description: 'Heavy rainfall detected.', icon: CloudRain });
    }
    if (current.main.temp > 35) {
      alerts.push({ severity: 'warning', title: 'Extreme Heat', description: `${Math.round(current.main.temp)}°C. Stay hydrated.`, icon: Sun });
    }
    return alerts;
  };

  const getWeatherIcon = (weatherMain) => {
    switch (weatherMain) {
      case 'Thunderstorm': return CloudLightning;
      case 'Rain': return CloudRain;
      case 'Drizzle': return CloudDrizzle;
      case 'Snow': return CloudSnow;
      case 'Clear': return Sun;
      default: return Cloud;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'severe': return 'bg-red-500';
      case 'warning': return 'bg-orange-500';
      case 'advisory': return 'bg-yellow-500';
      default: return 'bg-blue-500';
    }
  };

  useEffect(() => {
    refreshAllLocations();
  }, []);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      refreshAllLocations();
    }, 300000);

    return () => clearInterval(interval);
  }, [locations]);

  // Countdown timer for next refresh
  useEffect(() => {
    const countdown = setInterval(() => {
      setNextRefresh(prev => {
        if (prev <= 1) return 300;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdown);
  }, []);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') addLocation();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6 pt-6">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <CloudLightning className="w-10 h-10" />
            Storm Alert System Pro
          </h1>
          <p className="text-blue-200">Multi-location weather monitoring with maps & historical data</p>
          
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${mode === 'demo' ? 'bg-yellow-500/20 border-yellow-400/30' : 'bg-green-500/20 border-green-400/30'}`}>
              <div className={`w-2 h-2 rounded-full ${mode === 'demo' ? 'bg-yellow-400' : 'bg-green-400'} animate-pulse`}></div>
              <span className="text-sm font-medium text-white">{mode === 'demo' ? '🎭 Demo' : '🌐 Live'}</span>
            </div>
            <button onClick={() => setMode(mode === 'demo' ? 'live' : 'demo')} className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm border border-white/20 transition-colors">
              Switch to {mode === 'demo' ? 'Live' : 'Demo'}
            </button>
            <button onClick={refreshAllLocations} disabled={loading} className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-sm border border-white/20 transition-colors flex items-center gap-2">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh All
            </button>
            {lastUpdated && (
              <div className="px-4 py-2 bg-white/10 rounded-lg border border-white/20">
                <div className="text-xs text-blue-300">Last updated: {lastUpdated.toLocaleTimeString()}</div>
                <div className="text-xs text-blue-200">Next refresh: {Math.floor(nextRefresh / 60)}:{String(nextRefresh % 60).padStart(2, '0')}</div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Home },
            { id: 'maps', label: 'Weather Maps', icon: Navigation },
            { id: 'historical', label: 'Historical Data', icon: History }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-white/5 text-blue-200 hover:bg-white/10 border border-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Add Location Bar */}
        <div className="mb-6">
          <div className="flex gap-2 max-w-2xl mx-auto">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Add new location..."
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-white/10 backdrop-blur-sm text-white placeholder-gray-400 border border-white/20 focus:outline-none focus:border-white/40"
              />
            </div>
            <button onClick={addLocation} disabled={loading} className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50">
              <Plus className="w-5 h-5" />
              Add
            </button>
          </div>
          {error && (
            <p className="text-center text-red-300 text-sm mt-2">{error}</p>
          )}
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Active Alerts Summary */}
            {locations.some(loc => loc.alerts?.length > 0) && (
              <div className="bg-red-500/20 backdrop-blur-md rounded-2xl p-4 border border-red-500/30">
                <h3 className="text-white font-bold text-lg mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Active Weather Alerts
                </h3>
                <div className="space-y-2">
                  {locations.filter(loc => loc.alerts?.length > 0).map(loc => (
                    <div key={loc.id} className="bg-white/5 rounded-lg p-3">
                      <p className="text-white font-medium">{loc.name}</p>
                      {loc.alerts.map((alert, i) => (
                        <p key={i} className="text-sm text-red-200">• {alert.title}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Location Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {locations.map(location => {
                if (!location.data) return null;
                const WeatherIcon = getWeatherIcon(location.data.weather[0].main);
                
                return (
                  <div key={location.id} className="bg-white/10 backdrop-blur-md rounded-xl p-5 border border-white/20 relative hover:bg-white/15 transition-colors">
                    <button
                      onClick={() => removeLocation(location.id)}
                      className="absolute top-3 right-3 p-1 bg-red-500/20 hover:bg-red-500/40 rounded-full transition-colors"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                    
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white">{location.data.name}</h3>
                        <p className="text-blue-200 text-sm">{location.data.sys.country}</p>
                      </div>
                      <WeatherIcon className="w-10 h-10 text-white" />
                    </div>

                    <div className="mb-4">
                      <div className="text-4xl font-bold text-white">{Math.round(location.data.main.temp)}°C</div>
                      <p className="text-blue-200 capitalize">{location.data.weather[0].description}</p>
                    </div>

                    {location.alerts?.length > 0 && (
                      <div className="mb-3 space-y-1">
                        {location.alerts.slice(0, 2).map((alert, i) => (
                          <div key={i} className={`${getSeverityColor(alert.severity)} rounded px-2 py-1 text-xs text-white flex items-center gap-1`}>
                            <AlertTriangle className="w-3 h-3" />
                            {alert.title}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="bg-white/5 rounded p-2">
                        <div className="flex items-center gap-1 text-blue-300 mb-1">
                          <Wind className="w-3 h-3" />
                          <span>Wind</span>
                        </div>
                        <p className="text-white font-semibold">{Math.round(location.data.wind.speed)} m/s</p>
                      </div>
                      <div className="bg-white/5 rounded p-2">
                        <div className="flex items-center gap-1 text-blue-300 mb-1">
                          <Droplets className="w-3 h-3" />
                          <span>Humidity</span>
                        </div>
                        <p className="text-white font-semibold">{location.data.main.humidity}%</p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedLocation(location);
                        fetchHistoricalData(location);
                        setActiveTab('historical');
                      }}
                      className="mt-3 w-full py-2 bg-white/10 hover:bg-white/20 rounded text-white text-sm transition-colors flex items-center justify-center gap-2"
                    >
                      <TrendingUp className="w-4 h-4" />
                      View History
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weather Maps Tab */}
        {activeTab === 'maps' && (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <h3 className="text-white font-bold text-lg mb-3">Interactive Weather Map</h3>
              <p className="text-blue-200 text-sm mb-4">Live weather radar and forecasts for your tracked locations</p>
              
              <div className="bg-white/5 rounded-lg overflow-hidden" style={{ height: '600px' }}>
                <iframe
                  src={`https://embed.windy.com/embed2.html?lat=${locations[0]?.data?.coord?.lat || 51.5}&lon=${locations[0]?.data?.coord?.lon || -0.1}&detailLat=${locations[0]?.data?.coord?.lat || 51.5}&detailLon=${locations[0]?.data?.coord?.lon || -0.1}&width=650&height=600&zoom=5&level=surface&overlay=wind&product=ecmwf&menu=&message=true&marker=&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=default&metricTemp=default&radarRange=-1`}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Weather Map"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {locations.slice(0, 4).map(loc => loc.data && (
                <div key={loc.id} className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                  <h4 className="text-white font-bold mb-2">{loc.data.name} - Local Map</h4>
                  <div className="bg-white/5 rounded overflow-hidden" style={{ height: '250px' }}>
                    <iframe
                      src={`https://embed.windy.com/embed2.html?lat=${loc.data.coord.lat}&lon=${loc.data.coord.lon}&detailLat=${loc.data.coord.lat}&detailLon=${loc.data.coord.lon}&width=400&height=250&zoom=8&level=surface&overlay=rain&product=ecmwf&menu=&message=&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=default&metricTemp=default&radarRange=-1`}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                      title={`${loc.data.name} Local Map`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historical Data Tab */}
        {activeTab === 'historical' && (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold text-xl">30-Day Temperature History</h3>
                <select
                  value={selectedLocation?.id || locations[0]?.id}
                  onChange={(e) => {
                    const loc = locations.find(l => l.id === parseInt(e.target.value));
                    setSelectedLocation(loc);
                    fetchHistoricalData(loc);
                  }}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg border border-white/20 focus:outline-none focus:border-white/40"
                >
                  {locations.map(loc => (
                    <option key={loc.id} value={loc.id}>{loc.name}</option>
                  ))}
                </select>
              </div>

              {historicalData ? (
                <div>
                  <div className="mb-6">
                    <div className="flex items-baseline gap-4 mb-2">
                      <div className="text-5xl font-bold text-white">
                        {Math.round((historicalData[historicalData.length - 1]?.temp || 0))}°C
                      </div>
                      <div className="text-blue-200">Today</div>
                    </div>
                    <p className="text-blue-200 text-sm">
                      30-day average: {Math.round(historicalData.reduce((sum, d) => sum + d.temp, 0) / historicalData.length)}°C
                    </p>
                  </div>

                  <div className="relative h-64 bg-white/5 rounded-lg p-4">
                    <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
                      {/* Grid lines */}
                      {[0, 25, 50, 75, 100].map(y => (
                        <line key={y} x1="0" y1={y * 2} x2="800" y2={y * 2} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      ))}
                      
                      {/* Temperature area */}
                      <defs>
                        <linearGradient id="tempGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="rgba(59, 130, 246, 0.5)" />
                          <stop offset="100%" stopColor="rgba(59, 130, 246, 0.1)" />
                        </linearGradient>
                      </defs>
                      
                      {historicalData.length > 1 && (() => {
                        const temps = historicalData.map(d => d.temp);
                        const maxTemp = Math.max(...temps);
                        const minTemp = Math.min(...temps);
                        const range = maxTemp - minTemp || 1;
                        const points = historicalData.map((d, i) => {
                          const x = (i / (historicalData.length - 1)) * 800;
                          const y = 200 - ((d.temp - minTemp) / range) * 160 - 20;
                          return `${x},${y}`;
                        }).join(' ');
                        
                        return (
                          <>
                            <polyline
                              points={`0,200 ${points} 800,200`}
                              fill="url(#tempGradient)"
                            />
                            <polyline
                              points={points}
                              fill="none"
                              stroke="rgb(59, 130, 246)"
                              strokeWidth="3"
                            />
                          </>
                        );
                      })()}
                    </svg>

                    {/* X-axis labels */}
                    <div className="flex justify-between text-xs text-blue-300 mt-2">
                      <span>{historicalData[0]?.date}</span>
                      <span>{historicalData[Math.floor(historicalData.length / 2)]?.date}</span>
                      <span>{historicalData[historicalData.length - 1]?.date}</span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mt-6">
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-blue-300 text-sm mb-1">Average</p>
                      <p className="text-white text-2xl font-bold">
                        {Math.round(historicalData.reduce((sum, d) => sum + d.temp, 0) / historicalData.length)}°C
                      </p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-blue-300 text-sm mb-1">Maximum</p>
                      <p className="text-white text-2xl font-bold">
                        {Math.max(...historicalData.map(d => d.tempMax))}°C
                      </p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                      <p className="text-blue-300 text-sm mb-1">Minimum</p>
                      <p className="text-white text-2xl font-bold">
                        {Math.min(...historicalData.map(d => d.tempMin))}°C
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <RefreshCw className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-300" />
                  <p className="text-blue-200">Loading historical data...</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StormAlertApp;