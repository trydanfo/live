"use client"

import { useEffect } from "react"
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// on mobile, keep the dot a quarter of the way down so the bottom info card never sits on top of it.
// on desktop the card is small relative to the screen, so we just center normally.
function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap()
  useEffect(() => {
    const zoom = map.getZoom() ?? 16
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768
    if (!isMobile) {
      map.setView([lat, lng], zoom, { animate: true })
      return
    }
    const size = map.getSize()
    const point = map.project([lat, lng], zoom)
    const target = map.unproject(L.point(point.x, point.y + size.y * 0.25), zoom)
    map.setView(target, zoom, { animate: true })
  }, [lat, lng, map])
  return null
}

export function RideMap({ lat, lng }: { lat: number; lng: number }) {
  return (
    <MapContainer center={[lat, lng]} zoom={16} zoomControl={false} className="relative z-0 h-full w-full">
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CircleMarker
        center={[lat, lng]}
        radius={9}
        pathOptions={{ color: "#1a1710", weight: 2, fillColor: "#f7b500", fillOpacity: 1 }}
      />
      <Recenter lat={lat} lng={lng} />
    </MapContainer>
  )
}
