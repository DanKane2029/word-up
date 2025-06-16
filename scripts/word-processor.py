import csv
import os

words_csv_path = os.path.join(os.path.dirname(__file__), "..", "res", "words.csv")

words_dict: dict[int, list[str]] = {}

with open(words_csv_path, newline='') as words_csv:
	words_data_reader = csv.reader(words_csv)
	for row in words_data_reader:
		word = row[0]
		word_len = len(word)
		if word_len in words_dict:
			words_dict[word_len].append(word.upper())
		else:
			words_dict[word_len] = [word.upper()]

for word_len in words_dict:
	words_csv_file = words_csv_path = os.path.join(os.path.dirname(__file__), "..", "res", f"words-length-{word_len}.csv")
	with open(words_csv_file, 'w') as word_csv_file:
		writer = csv.writer(word_csv_file)
		writer.writerow(words_dict[word_len])
