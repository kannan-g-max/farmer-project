package com.farmeragri.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryRequest {
    private String name;
    private String tamilName;
    private String description;
    private Boolean active;
}
