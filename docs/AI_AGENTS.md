# AI Agents Documentation

## Overview

The AI-Powered Event Booking System integrates five specialized AI agents to enhance user experience, optimize operations, and provide intelligent insights. All agents are powered by **OpenAI GPT-4** or **Anthropic Claude** APIs.

## Architecture

```mermaid
graph TB
    subgraph AI Service Layer
        A[AI Router] --> B[Recommendation Agent]
        A --> C[Pricing Agent]
        A --> D[Fraud Detection Agent]
        A --> E[Content Generation Agent]
        A --> F[Analytics Agent]
    end

    subgraph External AI
        G[OpenAI API]
        H[Claude API]
    end

    subgraph Data Sources
        I[(User History)]
        J[(Booking Data)]
        K[(Event Data)]
        L[(Payment Data)]
    end

    B --> G
    C --> H
    D --> G
    E --> H
    F --> G

    B --> I
    B --> J
    C --> K
    C --> J
    D --> L
    D --> J
    E --> K
    F --> J
    F --> K
    F --> L
```

---

## 1. Recommendation Agent

### Purpose
Provides personalized event suggestions based on user behavior, booking history, preferences, and similar user profiles.

### Endpoint
`GET /api/v1/ai/recommendations`

### Input Data
| Field            | Source          | Description                              |
|------------------|-----------------|------------------------------------------|
| user_id          | JWT token       | Current authenticated user               |
| browsing_history | Application logs| Events the user has viewed               |
| past_bookings    | Bookings table  | Previously booked events and categories  |
| preferences      | User profile    | Category and location preferences        |
| similar_users    | Computed        | Users with similar booking patterns      |

### Output
- Ranked list of recommended events with confidence scores (0.0 - 1.0)
- Reasoning for each recommendation

### Algorithm
1. Fetch user's booking history and browsing patterns
2. Identify preferred categories, locations, price ranges
3. Find similar users via collaborative filtering
4. Build prompt with user context and available events
5. LLM ranks and explains recommendations
6. Cache results for 1 hour

### Configuration
| Parameter       | Default | Description                     |
|-----------------|---------|---------------------------------|
| max_results     | 10      | Maximum recommendations returned|
| min_score       | 0.5     | Minimum confidence threshold    |
| cache_ttl       | 3600s   | Cache duration                  |
| model           | gpt-4   | AI model to use                 |

---

## 2. Pricing Agent

### Purpose
Suggests dynamic pricing adjustments based on demand, time to event, seat availability, historical data, and market conditions.

### Endpoint
`GET /api/v1/ai/pricing/{event_id}`

### Input Data
| Field             | Source        | Description                           |
|-------------------|---------------|---------------------------------------|
| event_id          | URL parameter | Target event                          |
| current_prices    | Seats table   | Current pricing per category          |
| availability      | Seats table   | Current seat availability percentages |
| days_until_event  | Computed      | Days remaining until event date       |
| historical_sales  | Bookings table| Booking velocity and patterns         |
| similar_events    | Events table  | Pricing data from comparable events   |

### Output
- Suggested price per seat category
- Reasoning for each suggestion
- Price floor and ceiling boundaries

### Business Rules
| Rule                  | Value           | Description                          |
|-----------------------|-----------------|--------------------------------------|
| Max price increase    | +30%            | Maximum upward adjustment            |
| Max price decrease    | -20%            | Maximum downward adjustment          |
| Price floor           | Original * 0.8  | Minimum allowed price                |
| Price ceiling         | Original * 1.3  | Maximum allowed price                |
| Update frequency      | Every 6 hours   | How often pricing is recalculated    |

### Algorithm
1. Gather current availability and sales velocity
2. Calculate demand indicators (sold % vs. time remaining)
3. Compare with similar historical events
4. Build prompt with pricing context and constraints
5. LLM suggests prices within defined boundaries
6. Admin reviews and approves changes

---

## 3. Fraud Detection Agent

### Purpose
Detects suspicious booking and payment patterns to prevent fraudulent transactions.

### Endpoint
`POST /api/v1/ai/fraud-check`

### Input Data
| Field             | Source          | Description                           |
|-------------------|-----------------|---------------------------------------|
| booking_details   | Booking request | Event, seats, quantity, amount        |
| user_profile      | Users table     | Account age, booking history          |
| payment_info      | Payment request | Payment method, billing details       |
| session_data      | Application     | IP address, device, location          |
| velocity_data     | Computed        | Recent booking frequency              |

### Output
| Field           | Type    | Description                            |
|-----------------|---------|----------------------------------------|
| risk_score      | 0-100   | Overall fraud risk score               |
| risk_level      | string  | `low` (0-30), `medium` (31-70), `high` (71-100) |
| flags           | array   | Specific risk indicators identified    |
| recommendation  | string  | `allow`, `review`, `block`             |

### Risk Indicators
- New account with high-value booking
- Multiple bookings in rapid succession
- Mismatched billing and session location
- Unusual payment method for the user
- Bulk ticket purchases exceeding threshold
- Previously flagged IP address or device

### Action Thresholds
| Risk Level | Score Range | Action                              |
|------------|-------------|-------------------------------------|
| Low        | 0 - 30      | Allow transaction automatically     |
| Medium     | 31 - 70     | Flag for manual admin review        |
| High       | 71 - 100    | Block transaction, notify admin     |

---

## 4. Content Generation Agent

### Purpose
Automatically generates event descriptions, marketing copy, taglines, and highlight lists from basic event details.

### Endpoint
`POST /api/v1/ai/content/generate`

### Input Data
| Field        | Type   | Required | Description                    |
|--------------|--------|----------|--------------------------------|
| event_title  | string | Yes      | Name of the event              |
| category     | string | Yes      | Event category                 |
| location     | string | Yes      | Event venue                    |
| date         | string | Yes      | Event date                     |
| tone         | string | No       | `exciting`, `professional`, `casual`, `formal` (default: `exciting`) |
| keywords     | array  | No       | Additional keywords to include |

### Output
| Field        | Type   | Description                         |
|--------------|--------|-------------------------------------|
| description  | string | Full event description (150-300 words) |
| tagline      | string | Short marketing tagline             |
| highlights   | array  | 3-5 key event highlights            |

### Usage Guidelines
- Generated content is provided as a **draft** for admin review
- Admins can edit before publishing
- Content is not published automatically
- Supports regeneration with different tone/keywords

---

## 5. Analytics Agent

### Purpose
Analyzes booking data, revenue trends, and user behavior to generate actionable business insights in natural language.

### Endpoint
`GET /api/v1/ai/analytics/insights`

### Input Data
| Field       | Source          | Description                         |
|-------------|-----------------|-------------------------------------|
| date_range  | Query parameter | Analysis time period                |
| bookings    | Bookings table  | All bookings in the date range      |
| revenue     | Payments table  | Revenue data and trends             |
| events      | Events table    | Event performance data              |
| users       | Users table     | User registration and activity data |

### Output
| Field          | Type   | Description                        |
|----------------|--------|------------------------------------|
| insights       | array  | 3-5 natural language insights      |
| trends         | object | Booking, revenue, and category trends |
| recommendations| array  | Actionable business suggestions    |

### Insight Categories
- **Revenue Analysis:** Total revenue, growth rate, category breakdown
- **Booking Patterns:** Peak booking times, popular categories, conversion rates
- **User Behavior:** New vs. returning users, average booking value
- **Event Performance:** Top and underperforming events, fill rates
- **Forecasting:** Predicted bookings and revenue for upcoming events

---

## Global Configuration

### Environment Variables
```env
# AI Provider Selection
AI_PRIMARY_PROVIDER=openai          # openai or anthropic
AI_FALLBACK_PROVIDER=anthropic      # fallback if primary fails

# OpenAI Configuration
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4
OPENAI_MAX_TOKENS=2000
OPENAI_TEMPERATURE=0.7

# Anthropic Configuration
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-20250514
ANTHROPIC_MAX_TOKENS=2000
```

### Cost Management

| Strategy           | Description                                          |
|--------------------|------------------------------------------------------|
| Response Caching   | Cache AI responses in Redis with configurable TTL    |
| Token Budgets      | Set max tokens per request and daily limits          |
| Batch Processing   | Aggregate analytics queries into scheduled batches   |
| Model Selection    | Use cheaper models for simple tasks (content generation) |
| Rate Limiting      | Limit AI endpoint calls to 10/min per user           |

### Fallback Behavior

When the AI service is unavailable:
- **Recommendation Agent:** Returns popular events (most booked in last 30 days)
- **Pricing Agent:** Returns current prices unchanged
- **Fraud Detection Agent:** Applies rule-based checks (no LLM), flags medium-risk items for manual review
- **Content Generation Agent:** Returns an empty draft for manual entry
- **Analytics Agent:** Returns raw statistics without natural language insights

## Testing AI Agents

- Use **mock API responses** in development and CI to avoid API costs
- Maintain a **prompt regression test suite** to detect output quality changes
- Log all AI requests and responses for debugging and quality monitoring
- Use **deterministic seeds** where supported for reproducible test results
