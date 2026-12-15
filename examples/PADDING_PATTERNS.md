# Padding Patterns for Nested Diagrams

All diagrams now follow consistent padding patterns with clean increments creating smooth, even nesting.

## Pattern Summary

**Standard 5-level pattern (0.1 increments):**
- Level 1 (outermost): **0.4**
- Level 2: **0.3**
- Level 3: **0.2**
- Level 4: **0.1**
- Level 5 (content): **0.0**

**Deep 7-level pattern (0.05 increments):**
- Level 1: **0.4**
- Level 2: **0.3**
- Level 3: **0.2**
- Level 4: **0.15**
- Level 5: **0.1**
- Level 6: **0.05**
- Level 7: **0.0**

## Diagram-Specific Patterns

### 1. complex-nested-1.csv (5 levels)

```
0.4 → cloud (outermost)
0.3 → region_west, region_east
0.2 → vpc_west, vpc_east, storage, monitoring
0.1 → subnets, buckets, archive, metrics, logs
0.0 → servers (web, app, database)
```

**Changes made:**
- cloud: 0.3 → **0.4**
- regions: 0.2 → **0.3**
- vpcs: 0.15 → **0.2**
- buckets/archive/metrics/logs: 0.05 → **0.1**

### 2. deep-nested.csv (7 levels)

```
0.4  → enterprise (outermost)
0.3  → division
0.2  → department
0.15 → team
0.1  → project_a, project_b
0.05 → sprint_1, sprint_2, workstream_1, workstream_2
0.0  → task_1, task_2, task_3, task_4, epic_1, epic_2
```

**Changes made:**
- department: 0.25 → **0.2**
- team: 0.2 → **0.15**
- projects: 0.15 → **0.1**
- sprints/workstreams: 0.1 → **0.05**
- tasks/epics: 0.05 → **0.0**

### 3. microservices-grid.csv (3 levels, mostly flat)

```
0.2 → user_service, order_service, payment_service, cache_layer, monitoring
0.1 → user_api, user_db, order_api, order_db, payment_api, payment_db
0.1 → gateway, message_queue (standalone, no container)
0.1 → redis, prometheus, grafana (inside containers)
```

**Changes made:**
- services: 0.15 → **0.2**
- api/db components: 0.05 → **0.1**
- redis: 0 → **0.1** (now properly nested inside cache_layer)
- prometheus/grafana: 0 → **0.1** (now properly nested inside monitoring)

### 4. data-pipeline.csv (4 levels)

```
0.4 → pipeline (outermost)
0.3 → ingestion, processing, analytics
0.2 → source_api, source_stream, raw_storage, warehouse, ml_models
0.1 → api_1, kafka, s3_raw, validation, transformation, enrichment, redshift, training, inference
```

**Changes made:**
- pipeline: 0.25 → **0.4**
- stages: 0.2 → **0.3**
- sub-containers: 0.1 → **0.2**
- content: 0 or 0.05 → **0.1**

## Visual Effect

With grid padding = 0.5 (40 pixels) and these padding patterns:

**Between nesting levels:**
- 0.4 to 0.3 = 0.1 difference = 8 pixels on each side (16 pixels total gap)
- 0.3 to 0.2 = 0.1 difference = 8 pixels on each side (16 pixels total gap)
- 0.2 to 0.1 = 0.1 difference = 8 pixels on each side (16 pixels total gap)
- 0.1 to 0.0 = 0.1 difference = 8 pixels on each side (16 pixels total gap)

**Result:** Consistent 16-pixel gaps between each nesting level, creating smooth visual hierarchy with the matryoshka nesting effect.

## Why This Works

1. **Even increments** create predictable visual rhythm
2. **0.1 steps** provide enough separation without excessive whitespace
3. **Starting at 0.4** allows for 5 clear nesting levels
4. **Ending at 0.0** makes innermost content flush with its container's inner edge
5. **Deep nesting uses 0.05** when more than 5 levels are needed

## Regenerating

All diagrams regenerated with:
```bash
node src/index.js -n examples/[file].csv -s examples/spacing-microservices-style.json -r svg -o test-output/[file]
```

Gridlines are visible in all outputs for verification.
