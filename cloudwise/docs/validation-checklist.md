# Validation checklist

## Cost calculator
- Compare identical workload inputs across providers.
- Check that displayed hourly, monthly and yearly estimates use consistent units.
- Treat prices as illustrative, not live provider quotes.

## Scaling simulator
- Try steady traffic and a sudden spike.
- Check that instance counts stay within the configured bounds.
- Compare the scaling fleet with the fixed-size baseline.

## Scenarios
- With PostgreSQL configured, save and reload a scenario.
- Without a database, verify that the calculators remain usable and scenario errors are visible.
