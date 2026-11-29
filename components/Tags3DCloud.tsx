import React, { useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Text, OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { AuditListing } from '../types';
import { translations, Language } from '../translations';

interface Tags3DCloudProps {
  history: AuditListing[];
  lang: Language;
}

interface TagData {
  name: string;
  count: number;
}

const Tag = ({ text, count, position, onClick }: { text: string; count: number; position: [number, number, number]; onClick: (tag: string) => void }) => {
  const [hovered, setHovered] = useState(false);
  
  useFrame((state) => {
    // Optional: make tags face camera or bob slightly
  });

  return (
    <Float speed={0.5} rotationIntensity={0.2} floatIntensity={0.2}>
      <Text
        position={position}
        fontSize={hovered ? 0.8 : 0.5}
        color={hovered ? "#9C422B" : "#5D646B"}
        anchorX="center"
        anchorY="middle"
        onPointerOver={() => { document.body.style.cursor = 'pointer'; setHovered(true); }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; setHovered(false); }}
        onClick={() => onClick(text)}
      >
        {`${text} (${count})`}
      </Text>
    </Float>
  );
};

const WordCloud = ({ tags, onTagClick }: { tags: TagData[]; onTagClick: (tag: string) => void }) => {
  // Spherical distribution
  const words = useMemo(() => {
    const sphericalPoints: { position: [number, number, number]; text: string; count: number }[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // golden angle

    for (let i = 0; i < tags.length; i++) {
      const y = 1 - (i / (tags.length - 1)) * 2; // y goes from 1 to -1
      const radius = Math.sqrt(1 - y * y); // radius at y
      const theta = phi * i; // golden angle increment

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      const scale = 12; // Sphere radius
      sphericalPoints.push({
        position: [x * scale, y * scale, z * scale],
        text: tags[i].name,
        count: tags[i].count
      });
    }
    return sphericalPoints;
  }, [tags]);

  return (
    <group>
      {words.map((word, i) => (
        <Tag key={i} text={word.text} count={word.count} position={word.position} onClick={onTagClick} />
      ))}
    </group>
  );
};

const Tags3DCloud: React.FC<Tags3DCloudProps> = ({ history, lang }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const t = translations[lang];

  const uniqueTags = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    
    history.forEach(item => {
      const tagsToProcess: string[] = [];
      
      const isTagValid = (tag: string) => {
        if (!tag) return false;
        if (tag === item.title) return false;
        if (tag.length < 2 || tag.length > 50) return false;
        if (tag.split(/\s+/).length > 5) return false; // More than 5 words is likely a sentence/title
        return true;
      };

      if (item.audit.banderas_rojas) {
        item.audit.banderas_rojas.forEach(tag => {
          if (isTagValid(tag)) {
            tagsToProcess.push(tag);
          }
        });
      }
      
      const tipologia = item.audit.tipologia;
      if (isTagValid(tipologia)) {
        tagsToProcess.push(tipologia);
      }
      
      const ca = item.audit.comunidad_autonoma;
      if (isTagValid(ca)) {
        tagsToProcess.push(ca);
      }

      // Count unique tags per document to avoid double counting if a tag is both tipologia and in flags? 
      // Actually, usually they are different. Let's just count occurrences.
      new Set(tagsToProcess).forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(tagCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [history]);

  const filteredTags = useMemo(() => {
    return uniqueTags.filter(tag => 
      tag.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [uniqueTags, searchTerm]);

  const handleTagClick = (tag: string) => {
    navigate(`/history?tag=${encodeURIComponent(tag)}`);
  };

  if (uniqueTags.length === 0) {
     return (
        <div className="h-[600px] flex items-center justify-center text-muted">
            {t.notEnoughDataTags}
        </div>
     )
  }

  return (
    <div className="h-[80vh] w-full bg-paper rounded-md border border-line overflow-hidden relative">
      <div className="absolute top-4 left-4 z-10 bg-paper p-4 rounded-md border border-line w-64 space-y-4">
        <div>
          <h3 className="text-xl font-semibold text-ink mb-1">{t.opacityUniverseTitle}</h3>
          <p className="text-xs text-muted">{t.opacityUniverseSubtitle}</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={14} />
          <input 
            type="text" 
            placeholder={t.filterTagsPlaceholder} 
            className="w-full bg-canvas border border-line rounded-lg py-2 pl-9 pr-3 text-xs text-ink focus:border-accent outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <p className="text-xs text-muted">
          {t.showingTagsCount(filteredTags.length, uniqueTags.length)}
          <br/>
          {t.controlsHint3d}
        </p>
      </div>
      
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 20], fov: 60 }}>
        <color attach="background" args={['#F5F2EB']} />
        <fog attach="fog" args={['#F5F2EB', 0, 40]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        
        <WordCloud tags={filteredTags} onTagClick={handleTagClick} />
        
        <OrbitControls autoRotate={!searchTerm} autoRotateSpeed={0.1} enablePan={false} />
      </Canvas>
    </div>
  );
};

export default Tags3DCloud;
