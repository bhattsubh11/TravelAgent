import type { TravelDiscoveryService } from '@/core/application/contracts';
import type { TravelSearchRequest } from '@/core/model/travel';
import { discoverySchema } from '../Models/discovery';
export function startDiscovery(service: TravelDiscoveryService, request: TravelSearchRequest) {
  return service.startResearch(discoverySchema.parse(request));
}
