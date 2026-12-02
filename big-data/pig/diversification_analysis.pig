-- Apache Pig Script: 07 - State Crop Diversification & Share Preparation
-- Project: AgriInsight India (Apache Pig & Hive)

cleaned_crops = LOAD '/user/hadoop/crop_analysis/processed/cleaned_crops'
    USING PigStorage(',')
    AS (
        State: chararray,
        District: chararray,
        Crop_Year: int,
        Season: chararray,
        Crop: chararray,
        Area: double,
        Production: double,
        Yield: double
    );

-- Compute state-crop totals
by_state_crop = GROUP cleaned_crops BY (State, Crop);
state_crop_totals = FOREACH by_state_crop GENERATE
    FLATTEN(group) AS (State, Crop),
    SUM(cleaned_crops.Production) AS Crop_Production;

-- Compute overall state totals
by_state = GROUP state_crop_totals BY State;
state_totals = FOREACH by_state GENERATE
    group AS State,
    COUNT(state_crop_totals) AS Crop_Count,
    SUM(state_crop_totals.Crop_Production) AS State_Total_Production;

-- Join to calculate each crop's percentage share within the state
joined_shares = JOIN state_crop_totals BY State, state_totals BY State;

crop_shares = FOREACH joined_shares GENERATE
    state_crop_totals::State AS State,
    state_crop_totals::Crop AS Crop,
    state_crop_totals::Crop_Production AS Crop_Production,
    state_totals::State_Total_Production AS State_Total_Production,
    ROUND_TO((state_crop_totals::Crop_Production / state_totals::State_Total_Production) * 100.0, 4) AS Share_Pct;

STORE crop_shares INTO '/user/hadoop/crop_analysis/output/diversification_shares'
    USING PigStorage(',');
