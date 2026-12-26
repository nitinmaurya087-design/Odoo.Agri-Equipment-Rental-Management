'use client'

import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Float, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

function StylizedTractorModel() {
  const groupRef = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28
    }
  })

  return (
    <Float speed={1.6} rotationIntensity={0.2} floatIntensity={0.4}>
      <group ref={groupRef} position={[0, -0.3, 0]}>
        {/* Chassis / Body */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.6, 0.65, 0.9]} />
          <meshStandardMaterial color="#10b981" metalness={0.55} roughness={0.25} />
        </mesh>
        {/* Cabin */}
        <mesh position={[-0.3, 1.05, 0]}>
          <boxGeometry args={[0.85, 0.65, 0.8]} />
          <meshStandardMaterial color="#06b6d4" metalness={0.35} roughness={0.15} transparent opacity={0.85} />
        </mesh>
        {/* Rear Large Wheels */}
        <mesh position={[-0.45, 0.22, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.26, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        <mesh position={[-0.45, 0.22, -0.58]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.26, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        {/* Front Wheels */}
        <mesh position={[0.65, 0.08, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        <mesh position={[0.65, 0.08, -0.52]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} />
        </mesh>
        {/* Glowing Ground Ring */}
        <mesh position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.55, 48]} />
          <MeshDistortMaterial color="#10b981" distort={0.15} speed={2} transparent opacity={0.45} />
        </mesh>
      </group>
    </Float>
  )
}

export function Tractor3DShowcase({ className = 'h-64 w-full' }: { className?: string }) {
  return (
    <div className={className}>
      <Canvas camera={{ position: [3.2, 2.2, 3.2], fov: 42 }}>
        <ambientLight intensity={0.65} />
        <directionalLight position={[5, 8, 5]} intensity={1.4} color="#ffffff" />
        <pointLight position={[-4, 2, -4]} intensity={1.2} color="#10b981" />
        <StylizedTractorModel />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
      </Canvas>
    </div>
  )
}
