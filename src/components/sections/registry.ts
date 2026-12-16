import type { ComponentType } from 'react';
import type { SectionId } from '@/lib/tenant/schema';
import { Contact } from './contact';
import { Cta } from './cta';
import { Gallery } from './gallery';
import { Hero } from './hero';
import { PriceList } from './price-list';
import { Process } from './process';
import { Reviews } from './reviews';
import { Services } from './services';
import { Stats } from './stats';
import { Team } from './team';
import { Videos } from './videos';
import type { SectionProps } from './types';

export const sectionRegistry: Partial<Record<SectionId, ComponentType<SectionProps>>> = {
  hero: Hero,
  process: Process,
  services: Services,
  priceList: PriceList,
  gallery: Gallery,
  videos: Videos,
  team: Team,
  stats: Stats,
  reviews: Reviews,
  cta: Cta,
  contact: Contact,
};
