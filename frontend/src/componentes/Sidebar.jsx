'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar, SidebarBody, SidebarLink } from "@/componentes/interface/sidebar";
import { useI18n } from '@/i18n';
import { 
  LayoutDashboard, 
  BarChart3, 
  Moon, 
  Leaf, 
  ClipboardCheck, 
  ArrowUpRight,
  Settings
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from '@/contextos/AuthContext';
import styles from './Sidebar.module.css';

export default function AuraSidebar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { user, initials } = useAuth();

  const isActive = (href) => {
    if (href === '/inicio') return pathname === href;
    return pathname.startsWith(href);
  };

  const mainLinks = [
    { label: t('nav.home'),       href: "/inicio",   icon: <LayoutDashboard size={18} strokeWidth={1.75} /> },
    { label: t('nav.progress'),   href: "/progresso",     icon: <BarChart3 size={18} strokeWidth={1.75} /> },
  ];

  const wellnessLinks = [
    { label: t('nav.sleep'),        href: "/sono",       icon: <Moon size={18} strokeWidth={1.75} /> },
    { label: t('nav.pause'),        href: "/meditacoes", icon: <Leaf size={18} strokeWidth={1.75} /> },
    { label: t('assessment.title'), href: "/avaliacoes", icon: <ClipboardCheck size={18} strokeWidth={1.75} /> },
  ];

  const bottomLinks = [
    { label: t('settings.title'),   href: "/definicoes",    icon: <Settings size={18} strokeWidth={1.75} /> },
  ];

  const [open, setOpen] = React.useState(false);

  const userName = user?.display_name || user?.name || user?.user_metadata?.name || t('sidebar.profileName') || 'User';
  const userInitials = initials || userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <Sidebar open={open} setOpen={setOpen} animate={true}>
      <SidebarBody 
        className="justify-between"
        style={{
          background: 'var(--bg-sidebar)',
          backdropFilter: 'blur(40px) saturate(160%)',
          WebkitBackdropFilter: 'blur(40px) saturate(160%)',
          borderRight: '1px solid var(--border-primary)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          
          {/* Brand */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: open ? 'flex-start' : 'center',
            padding: open ? '0 12px' : '0',
            marginTop: '8px',
            marginBottom: '40px',
          }}>
            {open ? <Logo /> : <LogoIcon />}
          </div>

          {/* Main */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {mainLinks.map((link, idx) => (
              <SidebarLink key={idx} link={link} active={isActive(link.href)} />
            ))}
          </div>

          {/* Divider */}
          <div style={{ height: '1px', background: 'var(--border-primary)', margin: open ? '20px 12px' : '20px 8px' }} />
          
          {/* Section Label */}
          {open && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                padding: '0 12px',
                marginBottom: '8px',
                fontSize: '10px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: 'var(--fg-muted)',
                opacity: 0.5,
              }}
            >
              {t('sidebar.wellness')}
            </motion.div>
          )}

          {/* Wellness */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {wellnessLinks.map((link, idx) => (
              <SidebarLink key={idx} link={link} active={isActive(link.href)} />
            ))}
          </div>

          {/* Divider */}
          <div style={{ height: '1px', background: 'var(--border-primary)', margin: open ? '20px 12px' : '20px 8px' }} />
          
          {/* Settings */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {bottomLinks.map((link, idx) => (
              <SidebarLink key={idx} link={link} active={isActive(link.href)} />
            ))}
          </div>
        </div>

        {/* User Profile & Quick Action */}
        <div style={{ 
          borderTop: '1px solid var(--border-primary)', 
          paddingTop: '16px',
          paddingBottom: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          {/* Primary entry to the Aura conversation */}
          <div style={{ padding: open ? '0 8px' : '0', display: 'flex', justifyContent: 'center' }}>
            <Link
              href="/conversa"
              className={styles.askAura}
              aria-label="Ask Aura"
              title="Ask Aura"
              aria-current={isActive('/conversa') ? 'page' : undefined}
              style={{
                width: open ? '100%' : '40px',
                padding: open ? '0 12px' : '0',
              }}
            >
              <img 
                src="/aura-ai-logo.png" 
                alt=""
                aria-hidden="true"
                style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
              {open && <><span className={styles.askAuraLabel}>Ask Aura</span><ArrowUpRight size={16} aria-hidden="true" /></>}
            </Link>
          </div>

          <SidebarLink
            link={{
              label: userName,
              href: "/definicoes",
              icon: (
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'var(--brand-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#fff',
                  flexShrink: 0,
                  border: '1px solid var(--border-pill)',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)',
                }}>
                   {userInitials || 'A'}
                </div>
              ),
            }}
            active={false}
          />
        </div>
      </SidebarBody>
    </Sidebar>
  );
}

const Logo = () => (
  <Link href="/inicio" style={{ display: 'flex', alignItems: 'center', gap: '14px', textDecoration: 'none', position: 'relative', zIndex: 20 }}>
    <img 
      src="/aura-logo-dark.png"
      alt="Aura Logo"
      style={{ 
        width: '32px', 
        height: '32px', 
        borderRadius: '7px',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.3)',
        objectFit: 'contain'
      }}
    />
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      style={{ fontSize: '16px', fontWeight: 600, color: 'var(--fg-foreground)', letterSpacing: '0.06em', fontFamily: 'var(--aura-font-serif)' }}
    >
      AURA
    </motion.span>
  </Link>
);

const LogoIcon = () => (
  <Link href="/inicio" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', position: 'relative', zIndex: 20 }}>
    <img 
      src="/aura-logo-dark.png"
      alt="Aura Logo"
      style={{ 
        width: '32px', 
        height: '32px', 
        borderRadius: '7px',
        boxShadow: '0 2px 12px rgba(0, 0, 0, 0.3)',
        objectFit: 'contain'
      }}
    />
  </Link>
);
