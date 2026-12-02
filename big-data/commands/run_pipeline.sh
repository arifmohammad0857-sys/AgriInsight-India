#!/bin/bash
# ==============================================================================
# AgriInsight India - End-to-End Big Data Pipeline (HDFS -> Apache Pig -> Hive)
# ==============================================================================

set -e

echo "1. Verifying Hadoop HDFS & YARN Services..."
hdfs dfsadmin -report

echo "2. Creating HDFS Directory Hierarchy..."
hdfs dfs -mkdir -p /user/hadoop/crop_analysis/input
hdfs dfs -mkdir -p /user/hadoop/crop_analysis/staging
hdfs dfs -mkdir -p /user/hadoop/crop_analysis/processed
hdfs dfs -mkdir -p /user/hadoop/crop_analysis/output

echo "3. Uploading Agricultural CSV Dataset to HDFS..."
hdfs dfs -put -f ./big-data/sample_data/india_crop_production_demo.csv /user/hadoop/crop_analysis/input/india_crop_production.csv
hdfs dfs -ls /user/hadoop/crop_analysis/input/

echo "4. Executing Apache Pig ETL & Aggregation Scripts (MapReduce Mode)..."
pig -x mapreduce ./big-data/pig/load_data.pig
pig -x mapreduce ./big-data/pig/clean_data.pig
pig -x mapreduce ./big-data/pig/state_analysis.pig
pig -x mapreduce ./big-data/pig/crop_analysis.pig
pig -x mapreduce ./big-data/pig/seasonal_analysis.pig
pig -x mapreduce ./big-data/pig/production_stability.pig
pig -x mapreduce ./big-data/pig/diversification_analysis.pig

echo "5. Creating Hive Tables & Executing Analytical HiveQL Queries..."
hive -f ./big-data/hive/create_tables.hql
hive -f ./big-data/hive/state_analysis.hql > ./big-data/expected_output/state_summary_sample.csv
hive -f ./big-data/hive/crop_analysis.hql > ./big-data/expected_output/crop_summary_sample.csv
hive -f ./big-data/hive/seasonal_analysis.hql
hive -f ./big-data/hive/yearly_trends.hql
hive -f ./big-data/hive/top_states.hql
hive -f ./big-data/hive/diversification_analysis.hql
hive -f ./big-data/hive/district_rankings.hql
hive -f ./big-data/hive/production_stability.hql

echo "AgriInsight India Big Data pipeline execution completed."
