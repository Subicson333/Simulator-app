import { Router, Request, Response } from 'express';
import { MappingService } from '../services/MappingService';

const router = Router();

// Get all mappings
router.get('/', async (req: Request, res: Response) => {
  try {
    const mappings = await MappingService.getAllMappings();
    res.json(mappings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch mappings' });
  }
});

// Save all mappings (bulk replace)
router.post('/bulk', async (req: Request, res: Response) => {
  try {
    const mappings = req.body;

    // Ensure each mapping has an ID
    const mappingsWithIds = mappings.map((m: any) => ({
      ...m,
      id: m.id || `map_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    }));

    await MappingService.saveMappings(mappingsWithIds);

    res.json({
      success: true,
      message: 'Mappings saved successfully',
      count: mappingsWithIds.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save mappings' });
  }
});

// Create single mapping
router.post('/', async (req: Request, res: Response) => {
  try {
    const { sourcePath, targetField, rules } = req.body;
    const mappingId = `map_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const mappingData = {
      id: mappingId,
      sourcePath,
      targetField,
      rules: rules || [],
    };

    const mappings = await MappingService.getAllMappings();
    mappings.push(mappingData);
    await MappingService.saveMappings(mappings);

    res.json(mappingData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create mapping' });
  }
});

// Update single mapping
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const updated = await MappingService.updateMapping(id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Mapping not found' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update mapping' });
  }
});

// Delete single mapping
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await MappingService.deleteMapping(id);

    res.json({ success: true, message: 'Mapping deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete mapping' });
  }
});

export default router;
